import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  CENTER_TIER_ORDER,
  DEFAULT_MONTHLY_FORMULA_COST,
  DEFAULT_VACCINE_CHECKUP_ANNUAL,
  PLANNER_PRESETS,
  POSTPARTUM_MODE_ORDER,
  QUICK_POSTPARTUM_DAYS,
  QUICK_REIMBURSEMENT_RATES,
  getReferenceHospitalFee,
  getReferencePostpartumFee,
  parseAndCalculatePostpartumNewbornCost,
  type CenterPackageTier,
  type CostBreakdownItem,
  type DeliveryType,
  type FamilyTimeLevel,
  type FeedingMode,
  type PlannerErrorCode,
  type PlannerPreset,
  type PostpartumMode,
  type PostpartumNewbornRawInput,
  type PostpartumNewbornResult,
  type RestQualityLevel,
  type VaccinePlan,
} from '../../lib/postpartumNewbornCostPlanner'
import {
  AlertCircle,
  ArrowRight,
  Baby,
  CalendarDays,
  CheckCircle2,
  Coins,
  HeartPulse,
  Home,
  Info,
  Milk,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react'

const DEFAULT_PRESET = PLANNER_PRESETS[0]

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function formatSignedMoney(value: number): string {
  const abs = formatMoney(Math.abs(value))
  if (Math.abs(value) < 0.005) return '0.00'
  return value > 0 ? `+${abs}` : `-${abs}`
}

interface UiCopy {
  presetsTitle: string
  presetLabels: Record<PlannerPreset['id'], { title: string; subtitle: string }>
  resetBtn: string
  clearBtn: string
  copyReport: string
  postpartumSectionTitle: string
  postpartumModeLabel: string
  postpartumModes: Record<PostpartumMode, { title: string; desc: string }>
  centerTierLabel: string
  centerTiers: Record<CenterPackageTier, { title: string; desc: string }>
  postpartumDaysLabel: string
  daysUnit: string
  postpartumFeeLabel: string
  useRefBtn: string
  deliveryTypeLabel: string
  deliveryTypes: Record<DeliveryType, string>
  hospitalFeeLabel: string
  reimbursementRateLabel: string
  maternityAllowanceLabel: string
  newbornSectionTitle: string
  oneTimeGearLabel: string
  oneTimeGearHint: string
  monthlyConsumablesLabel: string
  monthlyConsumablesHint: string
  feedingModeLabel: string
  feedingModes: Record<FeedingMode, { title: string; desc: string }>
  monthlyFormulaLabel: string
  breastfeedingZeroHint: string
  vaccinePlanLabel: string
  vaccinePlans: Record<VaccinePlan, { title: string; desc: string }>
  vaccineAnnualCostLabel: string
  earlyEduLabel: string
  earlyEduHint: string
  nannyToggleLabel: string
  nannyToggleDesc: string
  nannyYes: string
  nannyNo: string
  nannySalaryLabel: string
  nannyMonthsLabel: string
  monthsUnit: string
  kpiFirstYearTitle: string
  kpiFirstYearSub: (monthlyAvg: string, gross: string) => string
  kpiPostpartumStageTitle: string
  kpiPostpartumStageSub: (sharePct: number, postpartumFee: string) => string
  kpiParentingStageTitle: string
  kpiParentingStageSub: (sharePct: number) => string
  kpiMedicalTitle: string
  kpiMedicalSub: (grossMed: string, oop: string) => string
  breakdownTitle: string
  stageSplitTitle: string
  stagePostpartumLabel: string
  stageParentingLabel: string
  breakdownLabels: Record<CostBreakdownItem['key'], string>
  medicalDetailTitle: string
  medGrossLabel: string
  medAllowanceLabel: string
  medRateLabel: string
  medOopLabel: string
  feedingCompareTitle: string
  feedingSaveBadge: (amount: string) => string
  feedingFormulaDiffNote: (diff: string) => string
  perYearUnit: string
  adviceTitle: string
  adviceModeBudget: (
    modeLabel: string,
    sharePct: number,
    cheapestLabel: string,
    savingsVsCenter: string
  ) => string
  adviceConsumablesFormula: (
    consumablesAndFormulaAnnual: string,
    formulaDiff: string
  ) => string
  adviceVaccines: (vaccineTotal: string, monthlyReserve: string) => string
  relatedToolsLabel: string
  maternityLinkText: string
  dueDateLinkText: string
  childCostLinkText: string
  disclaimer: string
  comparisonTitle: string
  comparisonSubtitle: string
  colMode: string
  colPostpartumFee: string
  colPostpartumStage: string
  colParentingStage: string
  colFirstYearTotal: string
  colDiffCurrent: string
  colRestQuality: string
  colFamilyTime: string
  currentBadge: string
  switchModeBtn: string
  restQualityLabels: Record<RestQualityLevel, { badge: string; detail: string }>
  familyTimeLabels: Record<FamilyTimeLevel, { badge: string; detail: string }>
  scheduleTitle: string
  scheduleSubtitle: (total: string) => string
  colMonth: string
  colPostpartumBirth: string
  colGear: string
  colConsumables: string
  colFormula: string
  colVaccine: string
  colEarlyEdu: string
  colNanny: string
  colMonthTotal: string
  colCumulative: string
  monthLabel: (idx: number) => string
  totalRowLabel: string
  emptyHint: string
  errors: Record<PlannerErrorCode, string>
}

function getUiCopy(lang: Language): UiCopy {
  if (lang === 'en-US') {
    return {
      presetsTitle: 'Scenario Presets',
      presetLabels: {
        balanced_nanny: { title: 'Postpartum Nanny · Balanced', subtitle: '28d · Mixed · Essential II' },
        home_frugal: { title: 'Home Care · Budget', subtitle: '28d · Breastfeeding · Free I' },
        center_standard: { title: 'Postpartum Center · Std', subtitle: '28d · C-section · Nanny 10m' },
        club_luxury: { title: 'Luxury Club · All-in', subtitle: '42d · VIP · Full vaccines' },
      },
      resetBtn: 'Reset',
      clearBtn: 'Clear',
      copyReport: 'Copy Summary',
      postpartumSectionTitle: 'Postpartum Care & Delivery Medical',
      postpartumModeLabel: 'Postpartum Care Mode',
      postpartumModes: {
        home_family: { title: 'Home Family Care', desc: 'Family support + meals' },
        live_in_nanny: { title: 'Live-in Yuesao (Nanny)', desc: 'Dedicated care at home' },
        postpartum_center: { title: 'Postpartum Center / Club', desc: 'All-inclusive facility' },
      },
      centerTierLabel: 'Center / Club Package Tier',
      centerTiers: {
        standard: { title: 'Standard Center', desc: 'Essential recovery care' },
        club_premium: { title: 'Premium Club', desc: 'Upgraded suite & spa' },
        club_vip: { title: 'VIP Luxury Club', desc: '1-on-1 nursing & suite' },
      },
      postpartumDaysLabel: 'Postpartum Duration',
      daysUnit: 'days',
      postpartumFeeLabel: 'Postpartum Care Fee',
      useRefBtn: 'Use Ref',
      deliveryTypeLabel: 'Delivery Method',
      deliveryTypes: {
        vaginal: 'Vaginal Delivery',
        cesarean: 'Cesarean Section',
      },
      hospitalFeeLabel: 'Hospital Delivery & Recovery Fee',
      reimbursementRateLabel: 'Medical Insurance Reimbursement (%)',
      maternityAllowanceLabel: 'Maternity Insurance Fixed Quota',
      newbornSectionTitle: 'Newborn Gear, Feeding & Year-1 Care',
      oneTimeGearLabel: 'One-Time Newborn Gear',
      oneTimeGearHint: 'Crib, stroller, car seat, bottles, sterilizer, clothes',
      monthlyConsumablesLabel: 'Monthly Consumables',
      monthlyConsumablesHint: 'Diapers, wipes, skincare, seasonal clothes (excl. formula)',
      feedingModeLabel: 'Feeding Method',
      feedingModes: {
        breastfeeding: { title: 'Breastfeeding', desc: 'Formula cost = 0' },
        mixed: { title: 'Mixed Feeding', desc: 'Breastmilk + formula' },
        formula: { title: 'Formula Only', desc: 'Full formula supply' },
      },
      monthlyFormulaLabel: 'Monthly Formula Cost',
      breastfeedingZeroHint: 'Pure breastfeeding sets monthly formula spend to 0.00.',
      vaccinePlanLabel: 'Vaccines & Pediatric Checkups',
      vaccinePlans: {
        free_only: { title: 'Free Class I Only', desc: 'Statutory + basic checkups' },
        essential_paid: { title: 'Core Class II', desc: 'PCV13 / Pentavalent / Rota' },
        full_paid: { title: 'Full Class II', desc: 'Comprehensive paid shots' },
      },
      vaccineAnnualCostLabel: 'Annual Vaccines & Checkups Cost',
      earlyEduLabel: 'Monthly Early Edu / Swimming / Toys',
      earlyEduHint: 'Baby swimming, early classes, books & toys',
      nannyToggleLabel: 'Hire Childcare Nanny (Yuer-sao)',
      nannyToggleDesc: 'Post-month daytime or live-in childcare support',
      nannyYes: 'Yes',
      nannyNo: 'No',
      nannySalaryLabel: 'Nanny Monthly Salary',
      nannyMonthsLabel: 'Months Hired (Year 1)',
      monthsUnit: 'mo',
      kpiFirstYearTitle: 'Year-1 Net Total Cost',
      kpiFirstYearSub: (monthlyAvg, gross) => `Avg ${monthlyAvg}/mo · Gross ${gross}`,
      kpiPostpartumStageTitle: 'Postpartum Stage Net',
      kpiPostpartumStageSub: (sharePct, postpartumFee) =>
        `${sharePct}% of Year-1 · Care fee ${postpartumFee}`,
      kpiParentingStageTitle: 'Parenting Stage Cost',
      kpiParentingStageSub: sharePct => `${sharePct}% of Year-1 (gear, daily, vaccines, nanny)`,
      kpiMedicalTitle: 'Insurance Reimbursed',
      kpiMedicalSub: (grossMed, oop) => `Hospital ${grossMed} · Out-of-pocket ${oop}`,
      breakdownTitle: 'First-Year Cost Breakdown & Stage Split',
      stageSplitTitle: 'Postpartum vs. Parenting Stage Split',
      stagePostpartumLabel: 'Postpartum Stage',
      stageParentingLabel: 'Parenting Stage',
      breakdownLabels: {
        postpartum: 'Postpartum Care',
        medical_oop: 'Delivery Medical (Net)',
        gear: 'One-Time Newborn Gear',
        consumables: 'Diapers & Daily Supplies (12m)',
        formula: 'Formula Milk (12m)',
        vaccines: 'Vaccines & Checkups',
        early_edu: 'Early Edu / Swim / Toys (12m)',
        nanny: 'Childcare Nanny',
      },
      medicalDetailTitle: 'Medical Insurance Deduction Summary',
      medGrossLabel: 'Gross Hospital Fee',
      medAllowanceLabel: 'Maternity Quota',
      medRateLabel: 'Insurance % on Rest',
      medOopLabel: 'Net Out-of-Pocket',
      feedingCompareTitle: 'Breastfeeding vs. Formula Annual Comparison',
      feedingSaveBadge: amount => `Saves ${amount}/yr vs Formula`,
      feedingFormulaDiffNote: diff =>
        `Pure breastfeeding saves about ${diff}/year in formula expenses compared to pure formula feeding.`,
      perYearUnit: '/ yr',
      adviceTitle: 'Budget Planning Insights',
      adviceModeBudget: (modeLabel, sharePct, cheapestLabel, savingsVsCenter) =>
        `Postpartum Choice (${modeLabel}): Postpartum + birth accounts for ${sharePct}% of Year-1 net cost. ${cheapestLabel} is the lowest-cost option, saving up to ${savingsVsCenter} vs. a postpartum center/club—choose based on budget and family support.`,
      adviceConsumablesFormula: (consumablesAndFormulaAnnual, formulaDiff) =>
        `Consumables & Formula (${consumablesAndFormulaAnnual}/yr): Calculate monthly diaper and tin usage before bulk-buying during promotions. Breastfeeding vs. pure formula makes an annual difference of ~${formulaDiff}.`,
      adviceVaccines: (vaccineTotal, monthlyReserve) =>
        `Class II Vaccines & Buffer (${vaccineTotal}/yr): Paid Class II vaccines are optional, but budgeting ~${monthlyReserve}/mo ahead avoids cash-flow spikes during months 2–6.`,
      relatedToolsLabel: 'Related Tools:',
      maternityLinkText: 'Maternity Leave Benefit',
      dueDateLinkText: 'Due Date Calculator',
      childCostLinkText: 'Child Raising Cost (0-18y)',
      disclaimer:
        'Note: Medical reimbursement caps, postpartum center pricing, vaccine availability, and regional living costs vary. All results are for planning reference only.',
      comparisonTitle: '3-Way Postpartum Care Comparison',
      comparisonSubtitle: 'Total Year-1 cost, mother rest quality & family time commitment',
      colMode: 'Postpartum Mode',
      colPostpartumFee: 'Care Fee',
      colPostpartumStage: 'Postpartum Stage',
      colParentingStage: 'Parenting Stage',
      colFirstYearTotal: 'Year-1 Net Total',
      colDiffCurrent: 'Diff vs Current',
      colRestQuality: 'Mother Rest Quality',
      colFamilyTime: 'Family Time Effort',
      currentBadge: 'Selected',
      switchModeBtn: 'Switch',
      restQualityLabels: {
        limited: { badge: 'Limited', detail: 'Night feeds & chores shared by family' },
        good: { badge: 'Good', detail: 'Dedicated nanny handles meals & night care' },
        optimal: { badge: 'Optimal', detail: '24/7 nursing team & meal service' },
      },
      familyTimeLabels: {
        high: { badge: 'Very High', detail: 'Needs 2+ family members rotating full-time' },
        medium: { badge: 'Moderate', detail: 'Grocery shopping & daytime coordination' },
        low: { badge: 'Low', detail: 'Mostly companionship & visits' },
      },
      scheduleTitle: '12-Month Funding Preparation Schedule',
      scheduleSubtitle: total => `12-month sum = Year-1 Net Total (${total})`,
      colMonth: 'Month',
      colPostpartumBirth: 'Postpartum+Birth',
      colGear: 'Gear',
      colConsumables: 'Consumables',
      colFormula: 'Formula',
      colVaccine: 'Vaccines',
      colEarlyEdu: 'Early Edu',
      colNanny: 'Nanny',
      colMonthTotal: 'Month Total',
      colCumulative: 'Cumulative',
      monthLabel: idx => `Month ${idx}`,
      totalRowLabel: '12-Mo Total',
      emptyHint: 'Enter valid numbers to generate your postpartum and Year-1 cost plan.',
      errors: {
        empty_required: 'Please fill in all required numeric fields.',
        invalid_number: 'Please enter valid numbers.',
        negative_value: 'Amounts cannot be negative.',
        days_out_of_range: 'Postpartum duration must be an integer between 14 and 60 days.',
        rate_out_of_range: 'Reimbursement percentage must be between 0 and 100.',
        nanny_months_out_of_range: 'Childcare nanny months must be an integer between 1 and 12.',
        amount_too_large: 'Entered amount exceeds reasonable calculation limits.',
      },
    }
  }

  if (lang === 'ja-JP') {
    return {
      presetsTitle: 'シナリオ別プリセット',
      presetLabels: {
        balanced_nanny: { title: '産後ドゥーラ · バランス', subtitle: '28日 · 混合 · 主要任意接種' },
        home_frugal: { title: '自宅ケア · 節約重視', subtitle: '28日 · 母乳 · 定期接種のみ' },
        center_standard: { title: '産後ケア施設 · 標準', subtitle: '28日 · 帝王切開 · ベビーシッター10ヶ月' },
        club_luxury: { title: '高級産後クラブ · フルケア', subtitle: '42日 · VIP · 全任意接種' },
      },
      resetBtn: 'リセット',
      clearBtn: 'クリア',
      copyReport: '結果をコピー',
      postpartumSectionTitle: '産後ケア方法・分娩入院医療費',
      postpartumModeLabel: '産後ケア方法',
      postpartumModes: {
        home_family: { title: '自宅・家族サポート', desc: '家族協力＋栄養食' },
        live_in_nanny: { title: '訪問産後ケア（月嫂）', desc: '自宅で専任ケア' },
        postpartum_center: { title: '産後ケア施設 / クラブ', desc: '宿泊・食事・看護込み' },
      },
      centerTierLabel: '産後施設・クラブのプランランク',
      centerTiers: {
        standard: { title: '標準施設プラン', desc: '基本ケア＋産後食' },
        club_premium: { title: 'プレミアムクラブ', desc: '個室スイート＋回復ケア' },
        club_vip: { title: 'VIP ラグジュアリー', desc: '1対1看護＋特別室' },
      },
      postpartumDaysLabel: '産後ケア日数',
      daysUnit: '日',
      postpartumFeeLabel: '産後ケア費用',
      useRefBtn: '参考値',
      deliveryTypeLabel: '分娩方法',
      deliveryTypes: {
        vaginal: '自然分娩',
        cesarean: '帝王切開',
      },
      hospitalFeeLabel: '分娩入院・回復医療費（総額）',
      reimbursementRateLabel: '医療保険の給付割合 (%)',
      maternityAllowanceLabel: '出産保険・定額給付額',
      newbornSectionTitle: 'ベビー用品・授乳・初年度育児費',
      oneTimeGearLabel: 'ベビー用品 初期一括費用',
      oneTimeGearHint: 'ベビーベッド、ベビーカー、チャイルドシート、哺乳瓶など',
      monthlyConsumablesLabel: '月平均消耗品費',
      monthlyConsumablesHint: 'おむつ、おしりふき、スキンケア、衣類（粉ミルク除く）',
      feedingModeLabel: '授乳方法',
      feedingModes: {
        breastfeeding: { title: '完全母乳', desc: '粉ミルク代 = 0' },
        mixed: { title: '混合栄養', desc: '母乳＋粉ミルク' },
        formula: { title: '完全ミルク', desc: '粉ミルク中心' },
      },
      monthlyFormulaLabel: '月平均粉ミルク代',
      breastfeedingZeroHint: '完全母乳の場合、粉ミルク代は 0.00 として計算されます。',
      vaccinePlanLabel: '予防接種・乳児健診プラン',
      vaccinePlans: {
        free_only: { title: '定期接種（無料）のみ', desc: '公費接種＋基本健診' },
        essential_paid: { title: '定期＋主要任意接種', desc: '小児肺炎球菌・ロタ等' },
        full_paid: { title: '定期＋フル任意接種', desc: 'フルセット接種＋健診' },
      },
      vaccineAnnualCostLabel: '年間 予防接種・健診費用',
      earlyEduLabel: '月平均 幼児教室・水泳・玩具費',
      earlyEduHint: 'ベビースイミング、知育、絵本・おもちゃ',
      nannyToggleLabel: '育児シッター（育児嫂）を雇う',
      nannyToggleDesc: '産後ケア後の日中・常駐育児サポート',
      nannyYes: '雇う',
      nannyNo: '雇わない',
      nannySalaryLabel: 'シッター月額報酬',
      nannyMonthsLabel: '初年度の雇用月数',
      monthsUnit: 'ヶ月',
      kpiFirstYearTitle: '初年度実質総費用',
      kpiFirstYearSub: (monthlyAvg, gross) => `月平均 ${monthlyAvg} · 給付前 ${gross}`,
      kpiPostpartumStageTitle: '産褥期実質コスト',
      kpiPostpartumStageSub: (sharePct, postpartumFee) =>
        `初年度の ${sharePct}% · ケア費 ${postpartumFee}`,
      kpiParentingStageTitle: '育児期コスト',
      kpiParentingStageSub: sharePct => `初年度の ${sharePct}%（用品・消耗品・接種・シッター）`,
      kpiMedicalTitle: '保険・出産給付控除額',
      kpiMedicalSub: (grossMed, oop) => `医療総額 ${grossMed} · 自己負担 ${oop}`,
      breakdownTitle: '初年度費用内訳・期間別比率',
      stageSplitTitle: '産褥期 vs 育児期 コスト配分',
      stagePostpartumLabel: '産褥期',
      stageParentingLabel: '育児期',
      breakdownLabels: {
        postpartum: '産後ケア費',
        medical_oop: '分娩医療費（自己負担）',
        gear: '初期ベビー用品',
        consumables: 'おむつ・日用品（12ヶ月）',
        formula: '粉ミルク代（12ヶ月）',
        vaccines: '予防接種・健診',
        early_edu: '幼児教室・水泳・玩具（12ヶ月）',
        nanny: '育児シッター費',
      },
      medicalDetailTitle: '医療保険・出産給付 控除内訳',
      medGrossLabel: '医療費総額',
      medAllowanceLabel: '出産定額給付',
      medRateLabel: '残額への保険割合',
      medOopLabel: '医療費自己負担',
      feedingCompareTitle: '母乳 vs 粉ミルク 年間差額比較',
      feedingSaveBadge: amount => `完全ミルク比 年 ${amount} 節約`,
      feedingFormulaDiffNote: diff =>
        `完全母乳は完全ミルクと比べ、年間で約 ${diff} の粉ミルク代差額が生じます。`,
      perYearUnit: '/ 年',
      adviceTitle: '資金計画アドバイス',
      adviceModeBudget: (modeLabel, sharePct, cheapestLabel, savingsVsCenter) =>
        `産後ケア選択（${modeLabel}）：産褥期＋分娩が初年度実質費用の ${sharePct}% を占めます。最安は「${cheapestLabel}」で産後施設比で最大 ${savingsVsCenter} 節約可能です。予算と家族支援で選びましょう。`,
      adviceConsumablesFormula: (consumablesAndFormulaAnnual, formulaDiff) =>
        `ミルク・おむつ（年 ${consumablesAndFormulaAnnual}）：月間消費量を基準に単価比較してからまとめ買いするのが有効です。完全母乳とミルクの年間差額は約 ${formulaDiff} です。`,
      adviceVaccines: (vaccineTotal, monthlyReserve) =>
        `任意予防接種（年 ${vaccineTotal}）：任意接種は選択制ですが、生後2〜6ヶ月に支出が集中するため月約 ${monthlyReserve} の事前積立を推奨します。`,
      relatedToolsLabel: '関連ツール:',
      maternityLinkText: '出産手当・産休給与',
      dueDateLinkText: '出産予定日計算',
      childCostLinkText: '子育て費用計算（0〜18歳）',
      disclaimer:
        '注：医療保険の給付上限、産後ケア施設の料金、予防接種費用は地域・病院により異なります。試算結果は計画の参考値としてご利用ください。',
      comparisonTitle: '3つの産後ケア方法 横断比較',
      comparisonSubtitle: '初年度総費用・産婦の休息品質・家族の時間負担を比較',
      colMode: '産後ケア方法',
      colPostpartumFee: 'ケア費用',
      colPostpartumStage: '産褥期コスト',
      colParentingStage: '育児期コスト',
      colFirstYearTotal: '初年度総費用',
      colDiffCurrent: '現在との差額',
      colRestQuality: '産婦の休息品質',
      colFamilyTime: '家族の時間負担',
      currentBadge: '選択中',
      switchModeBtn: '切替',
      restQualityLabels: {
        limited: { badge: '限定的', detail: '夜間授乳や家事を家族で分担する必要あり' },
        good: { badge: '良好', detail: '専任ケアと食事提供でしっかり休息可能' },
        optimal: { badge: '最高', detail: '24時間看護チーム＋栄養管理で休息最優先' },
      },
      familyTimeLabels: {
        high: { badge: '非常に高い', detail: '家族2名以上の交代フルサポートが必要' },
        medium: { badge: '中程度', detail: '食材調達と日中の連携サポートが必要' },
        low: { badge: '低い', detail: '主に面会と精神的サポートが中心' },
      },
      scheduleTitle: '月別資金準備計画表（12ヶ月）',
      scheduleSubtitle: total => `12ヶ月合計 = 初年度実質総費用（${total}）`,
      colMonth: '月',
      colPostpartumBirth: '産後+分娩',
      colGear: '初期用品',
      colConsumables: '消耗品',
      colFormula: 'ミルク',
      colVaccine: '接種健診',
      colEarlyEdu: '知育水泳',
      colNanny: 'シッター',
      colMonthTotal: '月間合計',
      colCumulative: '累計準備額',
      monthLabel: idx => `${idx}ヶ月目`,
      totalRowLabel: '12ヶ月合計',
      emptyHint: '有効な数値を入力すると、産後・初年度費用計画が表示されます。',
      errors: {
        empty_required: '必須の数値項目を入力してください。',
        invalid_number: '有効な数値を入力してください。',
        negative_value: 'マイナスの値は入力できません。',
        days_out_of_range: '産後ケア日数は 14〜60 日の整数で入力してください。',
        rate_out_of_range: '保険給付割合は 0〜100 の範囲で入力してください。',
        nanny_months_out_of_range: 'シッター雇用月数は 1〜12 ヶ月の整数で入力してください。',
        amount_too_large: '入力金額が上限を超えています。',
      },
    }
  }

  return {
    presetsTitle: '场景预设',
    presetLabels: {
      balanced_nanny: { title: '月嫂上门 · 均衡务实', subtitle: '28天 · 混合喂养 · 重点二类苗' },
      home_frugal: { title: '居家自理 · 省钱首选', subtitle: '28天 · 纯母乳 · 免费一类苗' },
      center_standard: { title: '月子中心 · 标准省心', subtitle: '28天 · 剖宫产 · 育儿嫂10个月' },
      club_luxury: { title: '高端月子会所 · 全套托管', subtitle: '42天 · 奢享套餐 · 全套二类苗' },
    },
    resetBtn: '恢复默认',
    clearBtn: '清空',
    copyReport: '复制规划摘要',
    postpartumSectionTitle: '月子方式与住院分娩报销',
    postpartumModeLabel: '月子方式',
    postpartumModes: {
      home_family: { title: '居家自理', desc: '家人照料 + 营养餐食' },
      live_in_nanny: { title: '月嫂上门', desc: '专业月嫂居家护理' },
      postpartum_center: { title: '月子中心 / 会所', desc: '专业机构套餐托管' },
    },
    centerTierLabel: '月子中心 / 月子会所套餐档位',
    centerTiers: {
      standard: { title: '月子中心 · 标准档', desc: '基础护理与月子餐' },
      club_premium: { title: '月子会所 · 尊享档', desc: '套房护理 + 产康项目' },
      club_vip: { title: '月子会所 · 奢享档', desc: '一对一专护 + 豪华套房' },
    },
    postpartumDaysLabel: '月子时长',
    daysUnit: '天',
    postpartumFeeLabel: '月子总费用（元）',
    useRefBtn: '填入参考价',
    deliveryTypeLabel: '分娩方式',
    deliveryTypes: {
      vaginal: '顺产',
      cesarean: '剖宫产',
    },
    hospitalFeeLabel: '住院分娩及恢复医疗总费（元）',
    reimbursementRateLabel: '医保报销比例（%）',
    maternityAllowanceLabel: '生育保险报销额（元）',
    newbornSectionTitle: '新生儿用品、喂养与首年育儿支出',
    oneTimeGearLabel: '新生儿用品一次性投入（元）',
    oneTimeGearHint: '婴儿床、推车、安全座椅、奶瓶消毒器、衣物等',
    monthlyConsumablesLabel: '月均消耗品费用（元/月）',
    monthlyConsumablesHint: '纸尿裤、湿巾、洗护用品、换季衣物（不含奶粉）',
    feedingModeLabel: '喂养方式',
    feedingModes: {
      breastfeeding: { title: '纯母乳喂养', desc: '奶粉费自动为 0' },
      mixed: { title: '混合喂养', desc: '母乳 + 奶粉补充' },
      formula: { title: '纯奶粉喂养', desc: '全量奶粉支出' },
    },
    monthlyFormulaLabel: '月均奶粉费用（元/月）',
    breastfeedingZeroHint: '纯母乳喂养时，月均及全年奶粉费自动按 0.00 元计入。',
    vaccinePlanLabel: '疫苗与体检方案',
    vaccinePlans: {
      free_only: { title: '仅免费一类疫苗', desc: '国家免疫规划 + 基础体检' },
      essential_paid: { title: '一类 + 重点二类', desc: '含五联 / 13价肺炎 / 轮状等' },
      full_paid: { title: '一类 + 全套二类', desc: '自费疫苗全覆盖 + 体检' },
    },
    vaccineAnnualCostLabel: '首年疫苗与体检总费（元/年）',
    earlyEduLabel: '早教 / 游泳 / 绘本玩具月均（元/月）',
    earlyEduHint: '宝宝游泳、感统早教课、绘本与玩具等',
    nannyToggleLabel: '是否请育儿嫂',
    nannyToggleDesc: '月子期结束后日常或住家带娃支持',
    nannyYes: '请育儿嫂',
    nannyNo: '暂不请',
    nannySalaryLabel: '育儿嫂月薪（元/月）',
    nannyMonthsLabel: '首年雇佣月数（1–12月）',
    monthsUnit: '个月',
    kpiFirstYearTitle: '首年净总费用（报销后）',
    kpiFirstYearSub: (monthlyAvg, gross) => `月均 ${monthlyAvg} 元 · 报销前 ${gross} 元`,
    kpiPostpartumStageTitle: '月子期净成本',
    kpiPostpartumStageSub: (sharePct, postpartumFee) =>
      `占首年 ${sharePct}% · 其中月子费 ${postpartumFee}`,
    kpiParentingStageTitle: '育儿期总成本',
    kpiParentingStageSub: sharePct => `占首年 ${sharePct}%（用品、喂养、疫苗、早教、育儿嫂）`,
    kpiMedicalTitle: '医保与生育险共报销',
    kpiMedicalSub: (grossMed, oop) => `住院总费 ${grossMed} · 报销后自付 ${oop}`,
    breakdownTitle: '首年费用明细与分段成本占比',
    stageSplitTitle: '月子期 vs 育儿期分段占比',
    stagePostpartumLabel: '月子期（含分娩自付）',
    stageParentingLabel: '育儿期（首年养育）',
    breakdownLabels: {
      postpartum: '月子服务/照料费',
      medical_oop: '住院分娩医疗自付',
      gear: '新生儿一次性用品',
      consumables: '纸尿裤与消耗品（12月）',
      formula: '奶粉支出（12月）',
      vaccines: '疫苗与体检费',
      early_edu: '早教/游泳/玩具（12月）',
      nanny: '育儿嫂工资',
    },
    medicalDetailTitle: '住院分娩医保报销测算明细',
    medGrossLabel: '住院总医疗费',
    medAllowanceLabel: '生育保险报销额',
    medRateLabel: '余款按医保比例报销',
    medOopLabel: '报销后自付金额',
    feedingCompareTitle: '母乳与奶粉喂养年度差额对比',
    feedingSaveBadge: amount => `比纯奶粉年省 ${amount} 元`,
    feedingFormulaDiffNote: diff =>
      `纯母乳喂养与纯奶粉喂养相比，首年仅奶粉一项即可拉开约 ${diff} 元的支出差额。`,
    perYearUnit: '/ 年',
    adviceTitle: '月子与新生儿首年规划建议',
    adviceModeBudget: (modeLabel, sharePct, cheapestLabel, savingsVsCenter) =>
      `月子方式按预算与家人支持选（当前：${modeLabel}）：月子期占首年总支出的 ${sharePct}%。「${cheapestLabel}」总花费最低，相比月子中心/会所可省约 ${savingsVsCenter} 元，建议结合产妇休息质量与家人陪护时间权衡。`,
    adviceConsumablesFormula: (consumablesAndFormulaAnnual, formulaDiff) =>
      `奶粉与纸尿裤（年计 ${consumablesAndFormulaAnnual} 元）：建议按月均消耗先算清用量与单片/单罐单价，再趁大促囤货避免浪费；纯母乳与纯奶粉年度差额约 ${formulaDiff} 元。`,
    adviceVaccines: (vaccineTotal, monthlyReserve) =>
      `二类疫苗自愿但建议提前列入预算（年计 ${vaccineTotal} 元）：2–6 月龄接种最密集，建议每月预留约 ${monthlyReserve} 元疫苗专项资金，避免单月现金流吃紧。`,
    relatedToolsLabel: '关联工具：',
    maternityLinkText: '生育津贴与产假工资',
    dueDateLinkText: '预产期计算器',
    childCostLinkText: '0-18岁养育成本',
    disclaimer:
      '注：各地医保报销目录与起付线、生育保险定额标准、月子中心价格及二类疫苗收费存在差异，本工具测算结果仅供参考。',
    comparisonTitle: '三种月子方式横向对比',
    comparisonSubtitle: '对比首年总费用、产妇休息质量与家人时间投入（当前选择与主结果实时一致）',
    colMode: '月子方式',
    colPostpartumFee: '月子费用',
    colPostpartumStage: '月子期净成本',
    colParentingStage: '育儿期成本',
    colFirstYearTotal: '首年总费用',
    colDiffCurrent: '与当前差额',
    colRestQuality: '产妇休息质量提示',
    colFamilyTime: '家人时间投入',
    currentBadge: '当前方案',
    switchModeBtn: '切换',
    restQualityLabels: {
      limited: { badge: '休息受限', detail: '夜醒喂奶与月子餐需家人协作，产妇易操劳' },
      good: { badge: '休息较好', detail: '专业月嫂照料宝宝与月子餐，夜间可较好休息' },
      optimal: { badge: '休息最优', detail: '24小时医护级母婴团队托管，产妇专心恢复' },
    },
    familyTimeLabels: {
      high: { badge: '投入极高', detail: '通常需 2 位以上家人全天候轮流照料与采买' },
      medium: { badge: '投入中等', detail: '家人负责日常采买、换班与部分家务配合' },
      low: { badge: '投入较低', detail: '仅需家人日常陪伴探视，无需承担繁重照护' },
    },
    scheduleTitle: '按月资金准备计划表（第 1–12 个月）',
    scheduleSubtitle: total => `12 个月合计 = 首年净总费用（${total} 元）`,
    colMonth: '月份',
    colPostpartumBirth: '月子+分娩自付',
    colGear: '一次性用品',
    colConsumables: '月均消耗品',
    colFormula: '奶粉费',
    colVaccine: '疫苗体检',
    colEarlyEdu: '早教游泳',
    colNanny: '育儿嫂',
    colMonthTotal: '本月合计',
    colCumulative: '累计资金需求',
    monthLabel: idx => `第 ${idx} 月`,
    totalRowLabel: '12个月合计',
    emptyHint: '请输入有效金额与天数以生成月子与新生儿首年费用规划。',
    errors: {
      empty_required: '请完整填写必填的金额与天数。',
      invalid_number: '请输入有效的数字。',
      negative_value: '金额或天数不能为负数。',
      days_out_of_range: '月子时长需为 14–60 之间的整数天。',
      rate_out_of_range: '医保报销比例需在 0%–100% 之间。',
      nanny_months_out_of_range: '育儿嫂雇佣月数需为 1–12 之间的整数。',
      amount_too_large: '输入金额超出合理测算上限，请检查。',
    },
  }
}

function buildCopySummary(
  result: PostpartumNewbornResult,
  ui: UiCopy
): string {
  const lines = [
    `=== ${ui.kpiFirstYearTitle}: ${formatMoney(result.firstYearNetTotal)} ===`,
    `${ui.postpartumModeLabel}: ${ui.postpartumModes[result.input.postpartumMode].title}${
      result.input.postpartumMode === 'postpartum_center'
        ? ` (${ui.centerTiers[result.input.centerPackageTier].title})`
        : ''
    } · ${result.input.postpartumDays} ${ui.daysUnit}`,
    `${ui.kpiPostpartumStageTitle}: ${formatMoney(result.postpartumStageNetCost)} (${result.postpartumSharePct}%)`,
    `${ui.kpiParentingStageTitle}: ${formatMoney(result.parentingStageCost)} (${result.parentingSharePct}%)`,
    `${ui.medGrossLabel}: ${formatMoney(result.input.hospitalDeliveryFee)} | ${ui.kpiMedicalTitle}: ${formatMoney(result.totalMedicalReimbursed)} | ${ui.medOopLabel}: ${formatMoney(result.medicalOutOfPocket)}`,
    `${ui.feedingModeLabel}: ${ui.feedingModes[result.input.feedingMode].title} (${formatMoney(result.annualFormulaCost)}${ui.perYearUnit})`,
    `--- ${ui.comparisonTitle} ---`,
    ...result.modeComparisons.map(
      m =>
        `- ${ui.postpartumModes[m.mode].title}: ${formatMoney(m.firstYearNetTotal)} (${ui.colDiffCurrent}: ${formatSignedMoney(m.diffVsCurrent)})`
    ),
    ui.disclaimer,
  ]
  return lines.join('\n')
}

export default function PostpartumNewbornCostPlanner() {
  const { language } = useI18n()
  const ui = useMemo(() => getUiCopy(language), [language])

  const [rawInput, setRawInput] = useState<PostpartumNewbornRawInput>(DEFAULT_PRESET.raw)
  const [activePreset, setActivePreset] = useState<PlannerPreset['id'] | null>(DEFAULT_PRESET.id)
  const [feeCustomized, setFeeCustomized] = useState(false)
  const [hospitalFeeCustomized, setHospitalFeeCustomized] = useState(false)

  const { result, error } = useMemo(
    () => parseAndCalculatePostpartumNewbornCost(rawInput),
    [rawInput]
  )

  const errorMessage = error ? ui.errors[error] : null

  const currentDaysNum = useMemo(() => {
    const n = Number(rawInput.postpartumDays)
    return Number.isFinite(n) && n >= 14 && n <= 60 ? Math.round(n) : 28
  }, [rawInput.postpartumDays])

  const refPostpartumFee = useMemo(
    () =>
      getReferencePostpartumFee(
        rawInput.postpartumMode,
        rawInput.centerPackageTier,
        currentDaysNum
      ),
    [rawInput.postpartumMode, rawInput.centerPackageTier, currentDaysNum]
  )

  const refHospitalFee = useMemo(
    () => getReferenceHospitalFee(rawInput.deliveryType),
    [rawInput.deliveryType]
  )

  const handleSelectPreset = (preset: PlannerPreset) => {
    setRawInput({ ...preset.raw })
    setActivePreset(preset.id)
    setFeeCustomized(false)
    setHospitalFeeCustomized(false)
  }

  const handleReset = () => {
    handleSelectPreset(DEFAULT_PRESET)
  }

  const handleClear = () => {
    setActivePreset(null)
    setFeeCustomized(true)
    setHospitalFeeCustomized(true)
    setRawInput(prev => ({
      ...prev,
      postpartumFee: '0',
      hospitalDeliveryFee: '0',
      medicalReimbursementRatePct: '0',
      maternityInsuranceAllowance: '0',
      oneTimeGearCost: '0',
      monthlyConsumablesCost: '0',
      monthlyFormulaCost: '0',
      vaccineAndCheckupAnnualCost: '0',
      monthlyEarlyEduAndSwimCost: '0',
      hasChildcareNanny: false,
      childcareNannyMonthlySalary: '0',
    }))
  }

  const handleModeChange = (mode: PostpartumMode, tier?: CenterPackageTier) => {
    setActivePreset(null)
    setRawInput(prev => {
      const nextTier = tier ?? prev.centerPackageTier
      const days = Number(prev.postpartumDays)
      const safeDays = Number.isFinite(days) && days >= 14 && days <= 60 ? Math.round(days) : 28
      const nextFee = getReferencePostpartumFee(mode, nextTier, safeDays)
      return {
        ...prev,
        postpartumMode: mode,
        centerPackageTier: nextTier,
        postpartumFee: feeCustomized ? prev.postpartumFee : String(nextFee),
      }
    })
  }

  const handleDaysChange = (daysStr: string) => {
    setActivePreset(null)
    setRawInput(prev => {
      const days = Number(daysStr)
      if (!feeCustomized && Number.isFinite(days) && days >= 14 && days <= 60) {
        const nextFee = getReferencePostpartumFee(
          prev.postpartumMode,
          prev.centerPackageTier,
          Math.round(days)
        )
        return { ...prev, postpartumDays: daysStr, postpartumFee: String(nextFee) }
      }
      return { ...prev, postpartumDays: daysStr }
    })
  }

  const handleDeliveryChange = (deliveryType: DeliveryType) => {
    setActivePreset(null)
    setRawInput(prev => ({
      ...prev,
      deliveryType,
      hospitalDeliveryFee: hospitalFeeCustomized
        ? prev.hospitalDeliveryFee
        : String(getReferenceHospitalFee(deliveryType)),
    }))
  }

  const handleFeedingChange = (feedingMode: FeedingMode) => {
    setActivePreset(null)
    setRawInput(prev => ({
      ...prev,
      feedingMode,
      monthlyFormulaCost: String(DEFAULT_MONTHLY_FORMULA_COST[feedingMode]),
    }))
  }

  const handleVaccinePlanChange = (vaccinePlan: VaccinePlan) => {
    setActivePreset(null)
    setRawInput(prev => ({
      ...prev,
      vaccinePlan,
      vaccineAndCheckupAnnualCost: String(DEFAULT_VACCINE_CHECKUP_ANNUAL[vaccinePlan]),
    }))
  }

  const copyText = useMemo(() => (result ? buildCopySummary(result, ui) : ''), [result, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Preset & Actions Bar */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-300">
              <Sparkles className="w-4 h-4 text-orange-500" />
              <span>{ui.presetsTitle}</span>
            </div>
            <div className="flex items-center gap-2">
              {result && <CopyButton text={copyText} label={ui.copyReport} />}
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {ui.resetBtn}
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {ui.clearBtn}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            {PLANNER_PRESETS.map(preset => {
              const active = activePreset === preset.id
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset)}
                  className={`p-2.5 text-left rounded-lg border transition-colors ${
                    active
                      ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40'
                      : 'border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-800/50 hover:border-gray-300'
                  }`}
                >
                  <div
                    className={`text-xs font-semibold ${
                      active
                        ? 'text-orange-600 dark:text-orange-400'
                        : 'text-gray-800 dark:text-gray-200'
                    }`}
                  >
                    {ui.presetLabels[preset.id].title}
                  </div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                    {ui.presetLabels[preset.id].subtitle}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Inputs Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Postpartum Care & Delivery Medical */}
          <div className="lg:col-span-6 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-5">
            <div className="flex items-center gap-2">
              <Home className="w-4 h-4 text-orange-500" />
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.postpartumSectionTitle}
              </h2>
            </div>

            {/* Postpartum Mode */}
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                {ui.postpartumModeLabel}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {POSTPARTUM_MODE_ORDER.map(mode => {
                  const active = rawInput.postpartumMode === mode
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => handleModeChange(mode)}
                      className={`p-2.5 text-left rounded-lg border transition-colors ${
                        active
                          ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40'
                          : 'border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-800/50 hover:border-gray-300'
                      }`}
                    >
                      <div
                        className={`text-xs font-semibold ${
                          active
                            ? 'text-orange-600 dark:text-orange-400'
                            : 'text-gray-800 dark:text-gray-200'
                        }`}
                      >
                        {ui.postpartumModes[mode].title}
                      </div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                        {ui.postpartumModes[mode].desc}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Center / Club Tier Selector */}
            {rawInput.postpartumMode === 'postpartum_center' && (
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  {ui.centerTierLabel}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {CENTER_TIER_ORDER.map(tier => {
                    const active = rawInput.centerPackageTier === tier
                    return (
                      <button
                        key={tier}
                        type="button"
                        onClick={() => handleModeChange('postpartum_center', tier)}
                        className={`p-2 text-left rounded-lg border transition-colors ${
                          active
                            ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40'
                            : 'border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-800/50 hover:border-gray-300'
                        }`}
                      >
                        <div
                          className={`text-xs font-semibold ${
                            active
                              ? 'text-orange-600 dark:text-orange-400'
                              : 'text-gray-800 dark:text-gray-200'
                          }`}
                        >
                          {ui.centerTiers[tier].title}
                        </div>
                        <div className="text-[11px] text-gray-500 dark:text-gray-400">
                          {ui.centerTiers[tier].desc}
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Postpartum Days & Fee */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  {ui.postpartumDaysLabel} ({ui.daysUnit})
                </label>
                <div className="flex gap-1.5 mb-2">
                  {QUICK_POSTPARTUM_DAYS.map(d => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => handleDaysChange(String(d))}
                      className={`flex-1 py-1 text-xs rounded-md border transition-colors ${
                        rawInput.postpartumDays === String(d)
                          ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 font-medium'
                          : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-300'
                      }`}
                    >
                      {d}
                      {ui.daysUnit}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min={14}
                  max={60}
                  step={1}
                  value={rawInput.postpartumDays}
                  onChange={e => handleDaysChange(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                    {ui.postpartumFeeLabel}
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setFeeCustomized(false)
                      setRawInput(prev => ({ ...prev, postpartumFee: String(refPostpartumFee) }))
                    }}
                    className="text-[11px] text-orange-600 dark:text-orange-400 hover:underline"
                  >
                    {ui.useRefBtn} ({refPostpartumFee})
                  </button>
                </div>
                <input
                  type="number"
                  min={0}
                  step={100}
                  value={rawInput.postpartumFee}
                  onChange={e => {
                    setActivePreset(null)
                    setFeeCustomized(true)
                    setRawInput(prev => ({ ...prev, postpartumFee: e.target.value }))
                  }}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                />
              </div>
            </div>

            {/* Delivery Type & Hospital Fee */}
            <div className="pt-2 border-t border-gray-100 dark:border-gray-800 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                    {ui.deliveryTypeLabel}
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['vaginal', 'cesarean'] as DeliveryType[]).map(type => {
                      const active = rawInput.deliveryType === type
                      return (
                        <button
                          key={type}
                          type="button"
                          onClick={() => handleDeliveryChange(type)}
                          className={`py-2 px-2 text-xs rounded-lg border transition-colors ${
                            active
                              ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 font-medium'
                              : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-gray-300'
                          }`}
                        >
                          {ui.deliveryTypes[type]}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-gray-700 dark:text-gray-300">
                      {ui.hospitalFeeLabel}
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setHospitalFeeCustomized(false)
                        setRawInput(prev => ({
                          ...prev,
                          hospitalDeliveryFee: String(refHospitalFee),
                        }))
                      }}
                      className="text-[11px] text-orange-600 dark:text-orange-400 hover:underline"
                    >
                      {ui.useRefBtn} ({refHospitalFee})
                    </button>
                  </div>
                  <input
                    type="number"
                    min={0}
                    step={100}
                    value={rawInput.hospitalDeliveryFee}
                    onChange={e => {
                      setActivePreset(null)
                      setHospitalFeeCustomized(true)
                      setRawInput(prev => ({ ...prev, hospitalDeliveryFee: e.target.value }))
                    }}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                  />
                </div>
              </div>

              {/* Insurance Rate & Maternity Allowance */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                    {ui.reimbursementRateLabel}
                  </label>
                  <div className="flex gap-1 mb-2">
                    {QUICK_REIMBURSEMENT_RATES.map(r => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => {
                          setActivePreset(null)
                          setRawInput(prev => ({
                            ...prev,
                            medicalReimbursementRatePct: String(r),
                          }))
                        }}
                        className={`flex-1 py-1 text-xs rounded-md border transition-colors ${
                          rawInput.medicalReimbursementRatePct === String(r)
                            ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 font-medium'
                            : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'
                        }`}
                      >
                        {r}%
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={1}
                    value={rawInput.medicalReimbursementRatePct}
                    onChange={e => {
                      setActivePreset(null)
                      setRawInput(prev => ({
                        ...prev,
                        medicalReimbursementRatePct: e.target.value,
                      }))
                    }}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                    {ui.maternityAllowanceLabel}
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={100}
                    value={rawInput.maternityInsuranceAllowance}
                    onChange={e => {
                      setActivePreset(null)
                      setRawInput(prev => ({
                        ...prev,
                        maternityInsuranceAllowance: e.target.value,
                      }))
                    }}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right: Newborn Gear, Feeding, Vaccines & Childcare Nanny */}
          <div className="lg:col-span-6 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-5">
            <div className="flex items-center gap-2">
              <Baby className="w-4 h-4 text-orange-500" />
              <h2 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.newbornSectionTitle}
              </h2>
            </div>

            {/* One-Time Gear & Monthly Consumables */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  {ui.oneTimeGearLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  step={100}
                  value={rawInput.oneTimeGearCost}
                  onChange={e => {
                    setActivePreset(null)
                    setRawInput(prev => ({ ...prev, oneTimeGearCost: e.target.value }))
                  }}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                />
                <p className="mt-1 text-[11px] text-gray-400">{ui.oneTimeGearHint}</p>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  {ui.monthlyConsumablesLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  step={50}
                  value={rawInput.monthlyConsumablesCost}
                  onChange={e => {
                    setActivePreset(null)
                    setRawInput(prev => ({ ...prev, monthlyConsumablesCost: e.target.value }))
                  }}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                />
                <p className="mt-1 text-[11px] text-gray-400">{ui.monthlyConsumablesHint}</p>
              </div>
            </div>

            {/* Feeding Mode & Monthly Formula */}
            <div className="space-y-3 pt-2 border-t border-gray-100 dark:border-gray-800">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  {ui.feedingModeLabel}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['breastfeeding', 'mixed', 'formula'] as FeedingMode[]).map(mode => {
                    const active = rawInput.feedingMode === mode
                    return (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => handleFeedingChange(mode)}
                        className={`p-2 text-left rounded-lg border transition-colors ${
                          active
                            ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40'
                            : 'border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-800/50 hover:border-gray-300'
                        }`}
                      >
                        <div
                          className={`text-xs font-semibold ${
                            active
                              ? 'text-orange-600 dark:text-orange-400'
                              : 'text-gray-800 dark:text-gray-200'
                          }`}
                        >
                          {ui.feedingModes[mode].title}
                        </div>
                        <div className="text-[11px] text-gray-500 dark:text-gray-400">
                          {ui.feedingModes[mode].desc}
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  {ui.monthlyFormulaLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  step={50}
                  disabled={rawInput.feedingMode === 'breastfeeding'}
                  value={rawInput.feedingMode === 'breastfeeding' ? '0' : rawInput.monthlyFormulaCost}
                  onChange={e => {
                    setActivePreset(null)
                    setRawInput(prev => ({ ...prev, monthlyFormulaCost: e.target.value }))
                  }}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                />
                {rawInput.feedingMode === 'breastfeeding' && (
                  <p className="mt-1 text-[11px] text-emerald-600 dark:text-emerald-400">
                    {ui.breastfeedingZeroHint}
                  </p>
                )}
              </div>
            </div>

            {/* Vaccines & Early Education */}
            <div className="space-y-3 pt-2 border-t border-gray-100 dark:border-gray-800">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                  {ui.vaccinePlanLabel}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(['free_only', 'essential_paid', 'full_paid'] as VaccinePlan[]).map(plan => {
                    const active = rawInput.vaccinePlan === plan
                    return (
                      <button
                        key={plan}
                        type="button"
                        onClick={() => handleVaccinePlanChange(plan)}
                        className={`p-2 text-left rounded-lg border transition-colors ${
                          active
                            ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40'
                            : 'border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-800/50 hover:border-gray-300'
                        }`}
                      >
                        <div
                          className={`text-xs font-semibold ${
                            active
                              ? 'text-orange-600 dark:text-orange-400'
                              : 'text-gray-800 dark:text-gray-200'
                          }`}
                        >
                          {ui.vaccinePlans[plan].title}
                        </div>
                        <div className="text-[11px] text-gray-500 dark:text-gray-400">
                          {ui.vaccinePlans[plan].desc}
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                    {ui.vaccineAnnualCostLabel}
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={100}
                    value={rawInput.vaccineAndCheckupAnnualCost}
                    onChange={e => {
                      setActivePreset(null)
                      setRawInput(prev => ({
                        ...prev,
                        vaccineAndCheckupAnnualCost: e.target.value,
                      }))
                    }}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                    {ui.earlyEduLabel}
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={50}
                    value={rawInput.monthlyEarlyEduAndSwimCost}
                    onChange={e => {
                      setActivePreset(null)
                      setRawInput(prev => ({
                        ...prev,
                        monthlyEarlyEduAndSwimCost: e.target.value,
                      }))
                    }}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                  />
                  <p className="mt-1 text-[11px] text-gray-400">{ui.earlyEduHint}</p>
                </div>
              </div>
            </div>

            {/* Childcare Nanny */}
            <div className="pt-2 border-t border-gray-100 dark:border-gray-800 space-y-3">
              <div className="p-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-800/50 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-gray-800 dark:text-gray-200 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-orange-500" />
                    {ui.nannyToggleLabel}
                  </div>
                  <div className="text-[11px] text-gray-500 dark:text-gray-400">
                    {ui.nannyToggleDesc}
                  </div>
                </div>
                <div className="flex gap-1.5">
                  {[true, false].map(flag => {
                    const active = rawInput.hasChildcareNanny === flag
                    return (
                      <button
                        key={String(flag)}
                        type="button"
                        onClick={() => {
                          setActivePreset(null)
                          setRawInput(prev => ({ ...prev, hasChildcareNanny: flag }))
                        }}
                        className={`px-3 py-1.5 text-xs rounded-lg border transition-colors ${
                          active
                            ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 font-medium'
                            : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'
                        }`}
                      >
                        {flag ? ui.nannyYes : ui.nannyNo}
                      </button>
                    )
                  })}
                </div>
              </div>

              {rawInput.hasChildcareNanny && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                      {ui.nannySalaryLabel}
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={100}
                      value={rawInput.childcareNannyMonthlySalary}
                      onChange={e => {
                        setActivePreset(null)
                        setRawInput(prev => ({
                          ...prev,
                          childcareNannyMonthlySalary: e.target.value,
                        }))
                      }}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
                      {ui.nannyMonthsLabel}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={12}
                      step={1}
                      value={rawInput.childcareNannyMonths}
                      onChange={e => {
                        setActivePreset(null)
                        setRawInput(prev => ({
                          ...prev,
                          childcareNannyMonths: e.target.value,
                        }))
                      }}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Error Banner */}
        {errorMessage && (
          <div className="flex items-center gap-2.5 p-4 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Empty State */}
        {!result && !errorMessage && (
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-8 text-center text-sm text-gray-500 dark:text-gray-400">
            {ui.emptyHint}
          </div>
        )}

        {/* Results */}
        {result && (
          <>
            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mb-1">
                  <span>{ui.kpiFirstYearTitle}</span>
                  <Wallet className="w-4 h-4 text-orange-500" />
                </div>
                <div className="text-2xl font-bold text-orange-600 dark:text-orange-400 tabular-nums">
                  {formatMoney(result.firstYearNetTotal)}
                </div>
                <div className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiFirstYearSub(
                    formatMoney(result.monthlyAverageNet),
                    formatMoney(result.firstYearGrossTotal)
                  )}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mb-1">
                  <span>{ui.kpiPostpartumStageTitle}</span>
                  <Home className="w-4 h-4 text-rose-500" />
                </div>
                <div className="text-2xl font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                  {formatMoney(result.postpartumStageNetCost)}
                </div>
                <div className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiPostpartumStageSub(
                    result.postpartumSharePct,
                    formatMoney(result.input.postpartumFee)
                  )}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mb-1">
                  <span>{ui.kpiParentingStageTitle}</span>
                  <Baby className="w-4 h-4 text-sky-500" />
                </div>
                <div className="text-2xl font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                  {formatMoney(result.parentingStageCost)}
                </div>
                <div className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiParentingStageSub(result.parentingSharePct)}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
                <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mb-1">
                  <span>{ui.kpiMedicalTitle}</span>
                  <ShieldCheck className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {formatMoney(result.totalMedicalReimbursed)}
                </div>
                <div className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                  {ui.kpiMedicalSub(
                    formatMoney(result.input.hospitalDeliveryFee),
                    formatMoney(result.medicalOutOfPocket)
                  )}
                </div>
              </div>
            </div>

            {/* Breakdown + Feeding & Advice */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Breakdown & Medical Deduction */}
              <div className="lg:col-span-6 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-5">
                <div className="flex items-center gap-2">
                  <Coins className="w-4 h-4 text-orange-500" />
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {ui.breakdownTitle}
                  </h3>
                </div>

                {/* Stage split bar */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-gray-600 dark:text-gray-400">
                    <span>{ui.stageSplitTitle}</span>
                    <span className="tabular-nums font-medium">
                      {result.postpartumSharePct}% / {result.parentingSharePct}%
                    </span>
                  </div>
                  <div className="w-full h-3 rounded-full overflow-hidden bg-gray-100 dark:bg-gray-800 flex">
                    <div
                      className="bg-rose-500 h-full transition-all"
                      style={{ width: `${result.postpartumSharePct}%` }}
                    />
                    <div
                      className="bg-sky-500 h-full transition-all"
                      style={{ width: `${result.parentingSharePct}%` }}
                    />
                  </div>
                  <div className="flex flex-wrap gap-4 text-[11px] text-gray-600 dark:text-gray-400">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" />
                      {ui.stagePostpartumLabel}: {formatMoney(result.postpartumStageNetCost)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-sky-500" />
                      {ui.stageParentingLabel}: {formatMoney(result.parentingStageCost)}
                    </span>
                  </div>
                </div>

                {/* 8 Item Bars */}
                <div className="space-y-2.5">
                  {result.breakdown.map(item => (
                    <div key={item.key} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-gray-700 dark:text-gray-300">
                          {ui.breakdownLabels[item.key]}
                        </span>
                        <span className="font-semibold text-gray-900 dark:text-gray-100 tabular-nums">
                          {formatMoney(item.amount)}{' '}
                          <span className="text-[11px] font-normal text-gray-500">
                            ({item.sharePct}%)
                          </span>
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-orange-500/80 transition-all"
                          style={{ width: `${Math.min(100, item.sharePct)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Medical Insurance Deduction Box */}
                <div className="p-3.5 rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-800 dark:text-gray-200">
                    <HeartPulse className="w-3.5 h-3.5 text-rose-500" />
                    {ui.medicalDetailTitle}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-400">
                        {ui.medGrossLabel}
                      </div>
                      <div className="font-semibold text-gray-900 dark:text-gray-100 tabular-nums">
                        {formatMoney(result.input.hospitalDeliveryFee)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-400">
                        {ui.medAllowanceLabel}
                      </div>
                      <div className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        -{formatMoney(result.appliedMaternityAllowance)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-400">
                        {ui.medRateLabel} ({result.input.medicalReimbursementRatePct}%)
                      </div>
                      <div className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        -{formatMoney(result.medicalInsuranceReimbursed)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-400">
                        {ui.medOopLabel}
                      </div>
                      <div className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
                        {formatMoney(result.medicalOutOfPocket)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Feeding Comparison + Advice */}
              <div className="lg:col-span-6 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-5">
                {/* Feeding Annual Diff */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Milk className="w-4 h-4 text-sky-500" />
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                        {ui.feedingCompareTitle}
                      </h3>
                    </div>
                    {result.feedingComparison.annualSavingsVsFormula > 0 && (
                      <span className="px-2 py-0.5 text-[11px] font-medium rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/50">
                        {ui.feedingSaveBadge(
                          formatMoney(result.feedingComparison.annualSavingsVsFormula)
                        )}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs">
                    {[
                      {
                        mode: 'breastfeeding' as FeedingMode,
                        val: result.feedingComparison.breastfeedingAnnual,
                      },
                      {
                        mode: 'mixed' as FeedingMode,
                        val: result.feedingComparison.mixedAnnual,
                      },
                      {
                        mode: 'formula' as FeedingMode,
                        val: result.feedingComparison.formulaAnnual,
                      },
                    ].map(row => {
                      const active = result.input.feedingMode === row.mode
                      return (
                        <div
                          key={row.mode}
                          className={`p-3 rounded-lg border ${
                            active
                              ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/40'
                              : 'border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-800/50'
                          }`}
                        >
                          <div className="text-[11px] text-gray-500 dark:text-gray-400">
                            {ui.feedingModes[row.mode].title}
                          </div>
                          <div className="mt-1 font-bold text-sm text-gray-900 dark:text-gray-100 tabular-nums">
                            {formatMoney(row.val)}
                          </div>
                          <div className="text-[10px] text-gray-400">{ui.perYearUnit}</div>
                        </div>
                      )
                    })}
                  </div>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">
                    {ui.feedingFormulaDiffNote(
                      formatMoney(result.feedingComparison.breastfeedingVsFormulaDiff)
                    )}
                  </p>
                </div>

                {/* Insights & Recommendations */}
                <div className="pt-3 border-t border-gray-100 dark:border-gray-800 space-y-3">
                  <div className="flex items-center gap-2">
                    <Info className="w-4 h-4 text-orange-500" />
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                      {ui.adviceTitle}
                    </h3>
                  </div>

                  <div className="flex items-start gap-2.5 p-3 rounded-lg text-xs leading-relaxed bg-orange-50 dark:bg-orange-950/30 text-orange-900 dark:text-orange-200 border border-orange-200 dark:border-orange-900/50">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-orange-500" />
                    <span>
                      {ui.adviceModeBudget(
                        ui.postpartumModes[result.input.postpartumMode].title,
                        result.postpartumSharePct,
                        ui.postpartumModes[result.cheapestMode].title,
                        formatMoney(Math.max(0, result.postpartumVsCenterSavings))
                      )}
                    </span>
                  </div>

                  <div className="flex items-start gap-2.5 p-3 rounded-lg text-xs leading-relaxed bg-gray-50 dark:bg-gray-800/60 text-gray-700 dark:text-gray-300">
                    <Milk className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
                    <span>
                      {ui.adviceConsumablesFormula(
                        formatMoney(result.annualConsumablesCost + result.annualFormulaCost),
                        formatMoney(result.feedingComparison.breastfeedingVsFormulaDiff)
                      )}
                    </span>
                  </div>

                  <div className="flex items-start gap-2.5 p-3 rounded-lg text-xs leading-relaxed bg-gray-50 dark:bg-gray-800/60 text-gray-700 dark:text-gray-300">
                    <Stethoscope className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>
                      {ui.adviceVaccines(
                        formatMoney(result.input.vaccineAndCheckupAnnualCost),
                        formatMoney(result.input.vaccineAndCheckupAnnualCost / 12)
                      )}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                    <span className="text-gray-500 dark:text-gray-400">
                      {ui.relatedToolsLabel}
                    </span>
                    <Link
                      to="/misc/maternity-leave-benefit-calculator"
                      className="inline-flex items-center gap-1 text-orange-600 dark:text-orange-400 hover:underline font-medium"
                    >
                      {ui.maternityLinkText}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <Link
                      to="/misc/due-date-calculator"
                      className="inline-flex items-center gap-1 text-orange-600 dark:text-orange-400 hover:underline font-medium"
                    >
                      {ui.dueDateLinkText}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <Link
                      to="/misc/child-raising-cost-calculator"
                      className="inline-flex items-center gap-1 text-orange-600 dark:text-orange-400 hover:underline font-medium"
                    >
                      {ui.childCostLinkText}
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>

                  <p className="text-[11px] text-gray-400 dark:text-gray-500 pt-2 border-t border-gray-100 dark:border-gray-800">
                    {ui.disclaimer}
                  </p>
                </div>
              </div>
            </div>

            {/* 3-Way Postpartum Mode Comparison */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {ui.comparisonTitle}
                </h3>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.comparisonSubtitle}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-3 font-medium">{ui.colMode}</th>
                      <th className="py-2 px-3 font-medium text-right">{ui.colPostpartumFee}</th>
                      <th className="py-2 px-3 font-medium text-right">{ui.colPostpartumStage}</th>
                      <th className="py-2 px-3 font-medium text-right">{ui.colParentingStage}</th>
                      <th className="py-2 px-3 font-medium text-right">{ui.colFirstYearTotal}</th>
                      <th className="py-2 px-3 font-medium text-right">{ui.colDiffCurrent}</th>
                      <th className="py-2 px-3 font-medium">{ui.colRestQuality}</th>
                      <th className="py-2 pl-3 font-medium">{ui.colFamilyTime}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70">
                    {result.modeComparisons.map(item => {
                      const restMeta = ui.restQualityLabels[item.restQuality]
                      const timeMeta = ui.familyTimeLabels[item.familyTime]
                      const modeTitle =
                        item.mode === 'postpartum_center'
                          ? `${ui.postpartumModes[item.mode].title} (${ui.centerTiers[result.input.centerPackageTier].title})`
                          : ui.postpartumModes[item.mode].title

                      return (
                        <tr
                          key={item.mode}
                          className={
                            item.isCurrent
                              ? 'bg-orange-50/70 dark:bg-orange-950/20 text-gray-900 dark:text-gray-100'
                              : 'text-gray-700 dark:text-gray-300'
                          }
                        >
                          <td className="py-3 pr-3 font-semibold whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <span>{modeTitle}</span>
                              {item.isCurrent ? (
                                <span className="px-1.5 py-0.5 text-[10px] rounded bg-orange-500 text-white font-medium">
                                  {ui.currentBadge}
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setFeeCustomized(false)
                                    handleModeChange(item.mode)
                                  }}
                                  className="px-1.5 py-0.5 text-[10px] rounded border border-gray-300 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:border-orange-500 hover:text-orange-600"
                                >
                                  {ui.switchModeBtn}
                                </button>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right tabular-nums">
                            {formatMoney(item.postpartumFee)}
                          </td>
                          <td className="py-3 px-3 text-right tabular-nums">
                            {formatMoney(item.postpartumStageNetCost)}
                          </td>
                          <td className="py-3 px-3 text-right tabular-nums">
                            {formatMoney(item.parentingStageCost)}
                          </td>
                          <td className="py-3 px-3 text-right tabular-nums font-bold text-gray-900 dark:text-gray-100">
                            {formatMoney(item.firstYearNetTotal)}
                          </td>
                          <td
                            className={`py-3 px-3 text-right tabular-nums font-medium ${
                              item.diffVsCurrent < 0
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : item.diffVsCurrent > 0
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-gray-500'
                            }`}
                          >
                            {formatSignedMoney(item.diffVsCurrent)}
                          </td>
                          <td className="py-3 px-3">
                            <span className="font-semibold text-gray-900 dark:text-gray-100">
                              {restMeta.badge}
                            </span>
                            <div className="text-[11px] text-gray-500 dark:text-gray-400">
                              {restMeta.detail}
                            </div>
                          </td>
                          <td className="py-3 pl-3">
                            <span className="font-semibold text-gray-900 dark:text-gray-100">
                              {timeMeta.badge}
                            </span>
                            <div className="text-[11px] text-gray-500 dark:text-gray-400">
                              {timeMeta.detail}
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 12-Month Funding Preparation Schedule */}
            <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 text-orange-500" />
                  <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                    {ui.scheduleTitle}
                  </h3>
                </div>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.scheduleSubtitle(formatMoney(result.firstYearNetTotal))}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-3 font-medium">{ui.colMonth}</th>
                      <th className="py-2 px-2 font-medium text-right">{ui.colPostpartumBirth}</th>
                      <th className="py-2 px-2 font-medium text-right">{ui.colGear}</th>
                      <th className="py-2 px-2 font-medium text-right">{ui.colConsumables}</th>
                      <th className="py-2 px-2 font-medium text-right">{ui.colFormula}</th>
                      <th className="py-2 px-2 font-medium text-right">{ui.colVaccine}</th>
                      <th className="py-2 px-2 font-medium text-right">{ui.colEarlyEdu}</th>
                      <th className="py-2 px-2 font-medium text-right">{ui.colNanny}</th>
                      <th className="py-2 px-2 font-medium text-right">{ui.colMonthTotal}</th>
                      <th className="py-2 pl-2 font-medium text-right">{ui.colCumulative}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70">
                    {result.monthlySchedule.map(row => (
                      <tr key={row.monthIndex} className="text-gray-700 dark:text-gray-300">
                        <td className="py-2 pr-3 font-medium text-gray-900 dark:text-gray-100 whitespace-nowrap">
                          {ui.monthLabel(row.monthIndex)}
                        </td>
                        <td className="py-2 px-2 text-right tabular-nums">
                          {formatMoney(row.postpartumAndBirth)}
                        </td>
                        <td className="py-2 px-2 text-right tabular-nums">
                          {formatMoney(row.oneTimeGear)}
                        </td>
                        <td className="py-2 px-2 text-right tabular-nums">
                          {formatMoney(row.consumables)}
                        </td>
                        <td className="py-2 px-2 text-right tabular-nums">
                          {formatMoney(row.formula)}
                        </td>
                        <td className="py-2 px-2 text-right tabular-nums">
                          {formatMoney(row.vaccineAndCheckup)}
                        </td>
                        <td className="py-2 px-2 text-right tabular-nums">
                          {formatMoney(row.earlyEdu)}
                        </td>
                        <td className="py-2 px-2 text-right tabular-nums">
                          {formatMoney(row.childcareNanny)}
                        </td>
                        <td className="py-2 px-2 text-right tabular-nums font-semibold text-gray-900 dark:text-gray-100">
                          {formatMoney(row.monthlyTotal)}
                        </td>
                        <td className="py-2 pl-2 text-right tabular-nums text-orange-600 dark:text-orange-400">
                          {formatMoney(row.cumulativeTotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-gray-200 dark:border-gray-700 font-semibold text-gray-900 dark:text-gray-100">
                      <td className="py-2.5 pr-3 whitespace-nowrap">{ui.totalRowLabel}</td>
                      <td className="py-2.5 px-2 text-right tabular-nums">
                        {formatMoney(result.postpartumStageNetCost)}
                      </td>
                      <td className="py-2.5 px-2 text-right tabular-nums">
                        {formatMoney(result.input.oneTimeGearCost)}
                      </td>
                      <td className="py-2.5 px-2 text-right tabular-nums">
                        {formatMoney(result.annualConsumablesCost)}
                      </td>
                      <td className="py-2.5 px-2 text-right tabular-nums">
                        {formatMoney(result.annualFormulaCost)}
                      </td>
                      <td className="py-2.5 px-2 text-right tabular-nums">
                        {formatMoney(result.input.vaccineAndCheckupAnnualCost)}
                      </td>
                      <td className="py-2.5 px-2 text-right tabular-nums">
                        {formatMoney(result.annualEarlyEduCost)}
                      </td>
                      <td className="py-2.5 px-2 text-right tabular-nums">
                        {formatMoney(result.nannyTotalCost)}
                      </td>
                      <td className="py-2.5 px-2 text-right tabular-nums text-orange-600 dark:text-orange-400">
                        {formatMoney(result.firstYearNetTotal)}
                      </td>
                      <td className="py-2.5 pl-2 text-right tabular-nums text-orange-600 dark:text-orange-400">
                        {formatMoney(result.firstYearNetTotal)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </ToolPage>
  )
}
