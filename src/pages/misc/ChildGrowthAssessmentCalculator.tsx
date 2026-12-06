import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  GROWTH_SCENARIO_PRESETS,
  MAX_AGE_MONTHS,
  MAX_AGE_YEARS,
  MAX_HEIGHT_CM,
  MAX_HISTORY_RECORDS,
  MAX_WEIGHT_KG,
  MIN_AGE_MONTHS,
  MIN_AGE_YEARS,
  MIN_HEIGHT_CM,
  MIN_WEIGHT_KG,
  buildSampleHistoryForPreset,
  formatDateIso,
  parseAndAssessChildGrowth,
  shiftDateByMonths,
  type AgeInputMode,
  type BmiAssessmentStatus,
  type ChildGender,
  type ChildGrowthErrorCode,
  type ConsultReasonCode,
  type GrowthCurveReferencePoint,
  type GrowthMeasuredPoint,
  type GrowthScenarioPreset,
  type HeightAssessmentStatus,
  type HistoryRecordRawInput,
  type OverallGrowthConclusion,
  type PercentileBand,
} from '../../lib/childGrowthAssessmentCalculator'
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Baby,
  Calendar,
  CheckCircle2,
  Info,
  LineChart,
  Plus,
  RotateCcw,
  Ruler,
  Scale,
  Stethoscope,
  Trash2,
  TrendingUp,
} from 'lucide-react'

const DEFAULT_PRESET = GROWTH_SCENARIO_PRESETS[0]

const QUICK_AGE_CHIPS: ReadonlyArray<{
  mode: AgeInputMode
  value: string
  months: number
}> = [
  { mode: 'months', value: '6', months: 6 },
  { mode: 'months', value: '12', months: 12 },
  { mode: 'months', value: '36', months: 36 },
  { mode: 'years', value: '6', months: 72 },
  { mode: 'years', value: '10', months: 120 },
  { mode: 'years', value: '14', months: 168 },
]

interface UiCopy {
  presetsTitle: string
  presetLabels: Record<GrowthScenarioPreset['id'], { title: string; subtitle: string }>
  resetBtn: string
  copyReport: string
  basicInputTitle: string
  genderLabel: string
  maleLabel: string
  femaleLabel: string
  ageLabel: string
  ageModeYears: string
  ageModeMonths: string
  ageHintYears: string
  ageHintMonths: string
  ageUnitYears: string
  ageUnitMonths: string
  currentDateLabel: string
  heightLabel: string
  heightUnit: string
  heightHint: string
  weightLabel: string
  weightUnit: string
  weightHint: string
  historyTitle: string
  historyCountBadge: (count: number) => string
  historyAddBtn: string
  historySampleBtn: string
  historyClearBtn: string
  historyEmptyHint: string
  historyColDate: string
  historyColHeight: string
  historyColWeight: string
  historyDeleteAria: string
  errors: Record<ChildGrowthErrorCode, string>
  bandLabels: Record<PercentileBand, string>
  heightStatusLabels: Record<HeightAssessmentStatus, string>
  bmiStatusLabels: Record<BmiAssessmentStatus, string>
  overallLabels: Record<OverallGrowthConclusion, { title: string; badge: string; desc: string }>
  kpiHeightTitle: string
  kpiWeightTitle: string
  kpiBmiTitle: string
  kpiOverallTitle: string
  approxPercentile: (p: number) => string
  medianRefText: (val: string) => string
  consultYes: string
  consultNo: string
  consultReasonsTitle: string
  consultReasons: Record<ConsultReasonCode, string>
  refTableTitle: string
  refTableSubtitle: (gender: ChildGender, ageText: string) => string
  refColMetric: string
  refColCurrent: string
  refColBand: string
  metricHeight: string
  metricWeight: string
  metricBmi: string
  chartsTitle: string
  chartsZeroHistoryNote: string
  chartsWithHistoryNote: (n: number) => string
  chartHeightTitle: string
  chartWeightTitle: string
  chartOverlayProjection: string
  chartLegendBandOuter: string
  chartLegendBandInner: string
  chartLegendP50: string
  chartLegendMeasured: string
  chartLegendProjection: string
  chartCurrentBadge: string
  ageAxisShort: (months: number) => string
  projectionTitle: string
  projectionSubtitle: (monthsSpan: number, capped: boolean) => string
  projectionHeightLabel: string
  projectionWeightLabel: string
  projectionRangeLabel: (min: string, max: string) => string
  projectionExpectedLabel: (val: string) => string
  projectionMethodVelocity: string
  projectionMethodChannel: string
  observedVelocityLabel: string
  refVelocityLabel: string
  perYearUnit: string
  disclaimerTitle: string
  disclaimerText: string
  reportHeader: string
}

const UI_COPY: Record<Language, UiCopy> = {
  'zh-CN': {
    presetsTitle: '常见测评场景预设',
    presetLabels: {
      toddler_boy: { title: '3 岁男童（含 1 年记录）', subtitle: '36 月龄 · 96.5 cm · 14.5 kg' },
      school_girl: { title: '8 岁女童（含 1 年记录）', subtitle: '8 岁 · 127.5 cm · 25.2 kg' },
      teen_boy: { title: '13 岁男生（零历史记录）', subtitle: '13 岁 · 158.0 cm · 46.5 kg' },
    },
    resetBtn: '恢复默认',
    copyReport: '复制测评摘要',
    basicInputTitle: '孩子基本资料与本次测量',
    genderLabel: '性别',
    maleLabel: '男童 / 男生',
    femaleLabel: '女童 / 女生',
    ageLabel: '年龄',
    ageModeYears: '按岁数 (0–18 岁)',
    ageModeMonths: '按月龄 (0–216 月)',
    ageHintYears: '支持小数，如 3.5 岁',
    ageHintMonths: '0–216 月龄',
    ageUnitYears: '岁',
    ageUnitMonths: '月龄',
    currentDateLabel: '本次测量日期',
    heightLabel: '身高',
    heightUnit: 'cm',
    heightHint: '35–220 cm',
    weightLabel: '体重',
    weightUnit: 'kg',
    weightHint: '1.5–150 kg',
    historyTitle: '历史测量记录（可选，最多 6 次）',
    historyCountBadge: count => `${count} / ${MAX_HISTORY_RECORDS} 条`,
    historyAddBtn: '添加历史记录',
    historySampleBtn: '填入近 1 年示例',
    historyClearBtn: '清空记录',
    historyEmptyHint: '暂无历史记录：生长曲线将仅显示本次测量点，并按同龄参考生长通道估算未来一年区间。',
    historyColDate: '测量日期',
    historyColHeight: '身高 (cm)',
    historyColWeight: '体重 (kg)',
    historyDeleteAria: '删除该条记录',
    errors: {
      invalid_gender: '请选择孩子的性别（男或女）。',
      invalid_age: '请输入有效年龄：0–18 岁或 0–216 月龄。',
      invalid_height: `请输入有效身高（${MIN_HEIGHT_CM}–${MAX_HEIGHT_CM} cm）。`,
      invalid_weight: `请输入有效体重（${MIN_WEIGHT_KG}–${MAX_WEIGHT_KG} kg）。`,
      invalid_current_date: '请选择有效的本次测量日期。',
      too_many_history_records: `历史记录最多支持 ${MAX_HISTORY_RECORDS} 条。`,
      invalid_history_date: '存在格式无效的历史测量日期，请检查或删除空行。',
      history_date_not_before_current: '历史测量日期必须早于本次测量日期。',
      history_age_before_birth: '历史测量日期推算已早于孩子出生时间，请核对年龄与日期。',
      duplicate_history_date: '历史记录中存在重复日期，请保留每天最多一条记录。',
      invalid_history_height: `历史记录中的身高必须在 ${MIN_HEIGHT_CM}–${MAX_HEIGHT_CM} cm 之间。`,
      invalid_history_weight: `历史记录中的体重必须在 ${MIN_WEIGHT_KG}–${MAX_WEIGHT_KG} kg 之间。`,
    },
    bandLabels: {
      below_p3: '< P3',
      p3_p25: 'P3 – P25',
      p25_p50: 'P25 – P50',
      p50_p75: 'P50 – P75',
      p75_p97: 'P75 – P97',
      above_p97: '> P97',
    },
    heightStatusLabels: {
      short: '偏矮 (< P3)',
      normal_low: '正常偏低 (P3–P25)',
      normal: '正常中等 (P25–P75)',
      normal_high: '正常偏高 (P75–P97)',
      tall: '明显偏高 (> P97)',
    },
    bmiStatusLabels: {
      underweight: '偏瘦 (< P3)',
      normal_lean: '正常偏瘦 (P3–P25)',
      normal: '正常匀称',
      overweight: '偏胖倾向 (超重范围)',
      obese: '明显偏胖 (> P97)',
    },
    overallLabels: {
      normal: {
        title: '生长发育处于参考范围内（正常）',
        badge: '正常范围',
        desc: '当前身高与 BMI 均位于同龄同性别正常参考区间内，建议保持均衡饮食、充足睡眠与规律户外运动，并定期复测记录生长趋势。',
      },
      short_alert: {
        title: '身高偏矮提示（低于 P3）',
        badge: '身高偏矮',
        desc: '身高低于同龄参考第 3 百分位（P3）。若持续偏离或年生长速度偏慢，建议尽早前往儿科或儿童生长发育门诊咨询评估。',
      },
      tall_note: {
        title: '身高明显偏高提示（高于 P97）',
        badge: '身高偏高',
        desc: '身高高于同龄参考第 97 百分位（P97）。虽多与遗传有关，但仍建议结合骨龄与发育进程定期随访，必要时咨询儿科医生。',
      },
      underweight_alert: {
        title: '体重 / BMI 偏瘦提示',
        badge: '体型偏瘦',
        desc: 'BMI 低于同龄参考第 3 百分位，提示偏瘦或体重增长偏慢，建议排查膳食摄入与消化吸收情况，并咨询儿科医生。',
      },
      overweight_alert: {
        title: '体重 / BMI 偏胖提示',
        badge: '偏胖倾向',
        desc: 'BMI 处于偏高或超重/肥胖参考区间，建议控制高糖高脂饮食与久坐时间、增加有氧运动，必要时咨询儿科营养门诊。',
      },
      mixed_alert: {
        title: '多指标超出常规参考区间',
        badge: '建议专科评估',
        desc: '身高与 BMI 均有指标位于常规关注区间之外，建议携带完整生长记录表前往儿科进一步咨询评估。',
      },
    },
    kpiHeightTitle: '身高百分位评估',
    kpiWeightTitle: '体重百分位评估',
    kpiBmiTitle: 'BMI 与体型评估',
    kpiOverallTitle: '综合生长发育结论',
    approxPercentile: p => `约第 ${p} 百分位`,
    medianRefText: val => `同龄中位数 P50：${val}`,
    consultYes: '建议咨询儿科医生进一步评估',
    consultNo: '暂无明显异常警告，保持定期监测',
    consultReasonsTitle: '重点关注提示',
    consultReasons: {
      height_below_p3: '身高低于同龄第 3 百分位（P3 偏矮警戒线）',
      height_above_p97: '身高高于同龄第 97 百分位（建议留意骨龄与发育节奏）',
      bmi_below_p3: 'BMI 低于同龄第 3 百分位（提示偏瘦/营养摄入需关注）',
      bmi_above_p97: 'BMI 高于同龄第 97 百分位（明显偏胖，建议儿科/营养科评估）',
      bmi_overweight_p75_p97: 'BMI 处于超重关注区间（约 P85–P97，建议调整饮食与运动）',
      slow_height_velocity: '按历史记录推算近期年生长速度低于同龄参考水平，建议儿科随访',
    },
    refTableTitle: '同龄同性别参考百分位对照（近似参考值）',
    refTableSubtitle: (gender, ageText) =>
      `${gender === 'male' ? '男童/男生' : '女童/女生'} · ${ageText} · 依据公开儿童生长参考分布整理`,
    refColMetric: '指标',
    refColCurrent: '当前实测',
    refColBand: '所处区间',
    metricHeight: '身高 (cm)',
    metricWeight: '体重 (kg)',
    metricBmi: 'BMI (kg/m²)',
    chartsTitle: '身高与体重生长曲线（SVG 参考区间带）',
    chartsZeroHistoryNote: '当前无历史记录：图中仅绘制本次测量点（实心圆点），未虚构历史轨迹。',
    chartsWithHistoryNote: n => `已连接 ${n} 条历史记录与本次测量点，可直观观察是否沿同一百分位通道稳步生长。`,
    chartHeightTitle: '身高随年龄生长曲线 (cm)',
    chartWeightTitle: '体重随年龄生长曲线 (kg)',
    chartOverlayProjection: '在曲线上叠加未来 1 年预估区间',
    chartLegendBandOuter: 'P3–P97 参考范围',
    chartLegendBandInner: 'P25–P75 核心范围',
    chartLegendP50: 'P50 中位数',
    chartLegendMeasured: '孩子测量点',
    chartLegendProjection: '未来 1 年预估',
    chartCurrentBadge: '本次',
    ageAxisShort: m => (m >= 24 ? `${Math.round((m / 12) * 10) / 10}岁` : `${Math.round(m)}月`),
    projectionTitle: '未来一年生长预估区间',
    projectionSubtitle: (monthsSpan, capped) =>
      capped
        ? `距 18–19 岁成人平台期剩余约 ${monthsSpan} 个月，预估已接近成年参考曲线`
        : `基于未来 12 个月生长推算（目标月龄 +12 月）`,
    projectionHeightLabel: '预计 1 年后身高区间',
    projectionWeightLabel: '预计 1 年后体重区间',
    projectionRangeLabel: (min, max) => `${min} ~ ${max}`,
    projectionExpectedLabel: val => `中心估计约 ${val}`,
    projectionMethodVelocity: '算法：结合历史实测生长速度与当前百分位通道平滑推算',
    projectionMethodChannel: '算法：无历史跨度记录，按当前百分位通道及同龄参考速度推算',
    observedVelocityLabel: '实测折算年增速',
    refVelocityLabel: '同龄 P50 年参考增量',
    perYearUnit: '/年',
    disclaimerTitle: '重要医疗免责声明与数据说明',
    disclaimerText:
      '本工具参考区间依据 WHO 儿童生长标准及公开青少年生长发育参考数据整理为近似常模，仅供家长日常记录与科普参考，不能替代执业医师的临床诊断。孩子的生长受遗传、营养、睡眠、内分泌及青春期启动早晚等多种因素影响；若身高/体重持续低于 P3、高于 P97、BMI 明显偏瘦或偏胖、或生长曲线短期跨越大区间下滑，请及时咨询儿科或儿童保健科医生。',
    reportHeader: 'DevToolBox 儿童生长发育测评摘要（仅供参考）',
  },
  'en-US': {
    presetsTitle: 'Quick Scenario Presets',
    presetLabels: {
      toddler_boy: { title: '3-Year-Old Boy (with 1y history)', subtitle: '36m · 96.5 cm · 14.5 kg' },
      school_girl: { title: '8-Year-Old Girl (with 1y history)', subtitle: '8 yrs · 127.5 cm · 25.2 kg' },
      teen_boy: { title: '13-Year-Old Boy (no history)', subtitle: '13 yrs · 158.0 cm · 46.5 kg' },
    },
    resetBtn: 'Reset',
    copyReport: 'Copy Summary',
    basicInputTitle: 'Child Profile & Current Measurements',
    genderLabel: 'Sex',
    maleLabel: 'Boy / Male',
    femaleLabel: 'Girl / Female',
    ageLabel: 'Age',
    ageModeYears: 'Years (0–18)',
    ageModeMonths: 'Months (0–216)',
    ageHintYears: 'Decimals allowed, e.g. 3.5',
    ageHintMonths: '0–216 months',
    ageUnitYears: 'yrs',
    ageUnitMonths: 'mo',
    currentDateLabel: 'Measurement Date',
    heightLabel: 'Height',
    heightUnit: 'cm',
    heightHint: '35–220 cm',
    weightLabel: 'Weight',
    weightUnit: 'kg',
    weightHint: '1.5–150 kg',
    historyTitle: 'Past Measurements (Optional, up to 6)',
    historyCountBadge: count => `${count} / ${MAX_HISTORY_RECORDS}`,
    historyAddBtn: 'Add Record',
    historySampleBtn: 'Load 1-Year Sample',
    historyClearBtn: 'Clear History',
    historyEmptyHint:
      'No past records: the growth chart shows only the current measurement point, and the 1-year forecast uses the child’s current percentile channel.',
    historyColDate: 'Date',
    historyColHeight: 'Height (cm)',
    historyColWeight: 'Weight (kg)',
    historyDeleteAria: 'Delete record',
    errors: {
      invalid_gender: 'Please select male or female.',
      invalid_age: 'Please enter a valid age between 0–18 years or 0–216 months.',
      invalid_height: `Height must be between ${MIN_HEIGHT_CM} and ${MAX_HEIGHT_CM} cm.`,
      invalid_weight: `Weight must be between ${MIN_WEIGHT_KG} and ${MAX_WEIGHT_KG} kg.`,
      invalid_current_date: 'Please enter a valid current measurement date.',
      too_many_history_records: `At most ${MAX_HISTORY_RECORDS} historical records are supported.`,
      invalid_history_date: 'One of the history records has an invalid date.',
      history_date_not_before_current: 'History dates must be strictly earlier than the current measurement date.',
      history_age_before_birth: 'A history record date falls before the child’s estimated birth date.',
      duplicate_history_date: 'Duplicate dates found in history records.',
      invalid_history_height: `History height must be between ${MIN_HEIGHT_CM} and ${MAX_HEIGHT_CM} cm.`,
      invalid_history_weight: `History weight must be between ${MIN_WEIGHT_KG} and ${MAX_WEIGHT_KG} kg.`,
    },
    bandLabels: {
      below_p3: '< P3',
      p3_p25: 'P3 – P25',
      p25_p50: 'P25 – P50',
      p50_p75: 'P50 – P75',
      p75_p97: 'P75 – P97',
      above_p97: '> P97',
    },
    heightStatusLabels: {
      short: 'Short (< P3)',
      normal_low: 'Lower-Normal (P3–P25)',
      normal: 'Average-Normal (P25–P75)',
      normal_high: 'Upper-Normal (P75–P97)',
      tall: 'Tall (> P97)',
    },
    bmiStatusLabels: {
      underweight: 'Underweight (< P3)',
      normal_lean: 'Lean-Normal (P3–P25)',
      normal: 'Healthy / Normal',
      overweight: 'Overweight Risk',
      obese: 'Markedly High (> P97)',
    },
    overallLabels: {
      normal: {
        title: 'Within Expected Growth Reference Range (Normal)',
        badge: 'Normal Range',
        desc: 'Current height and BMI-for-age fall within typical reference ranges. Maintain balanced nutrition, sleep, and regular tracking.',
      },
      short_alert: {
        title: 'Short Stature Note (< P3)',
        badge: 'Below P3 Height',
        desc: 'Height is below the 3rd percentile for age and sex. Consider consulting a pediatrician to evaluate growth velocity and genetic/endocrine factors.',
      },
      tall_note: {
        title: 'Tall Stature Note (> P97)',
        badge: 'Above P97 Height',
        desc: 'Height is above the 97th percentile. Often familial, though monitoring pubertal timing and consulting a pediatrician if sudden acceleration occurs is helpful.',
      },
      underweight_alert: {
        title: 'Underweight / Low BMI Note',
        badge: 'Underweight',
        desc: 'BMI-for-age is below the 3rd percentile. Review nutrition intake and consult a pediatrician if weight gain has stalled.',
      },
      overweight_alert: {
        title: 'Overweight / High BMI Note',
        badge: 'Overweight Risk',
        desc: 'BMI-for-age is in an elevated range. Focus on balanced family meals and daily active play, and consult a pediatrician for tailored guidance.',
      },
      mixed_alert: {
        title: 'Multiple Metrics Outside Typical Range',
        badge: 'Consult Pediatrician',
        desc: 'Both height and BMI-for-age lie outside central reference bands. Please review the full growth curve with a pediatrician.',
      },
    },
    kpiHeightTitle: 'Height Percentile',
    kpiWeightTitle: 'Weight Percentile',
    kpiBmiTitle: 'BMI & Body Status',
    kpiOverallTitle: 'Overall Assessment',
    approxPercentile: p => `~P${p}`,
    medianRefText: val => `Age P50 median: ${val}`,
    consultYes: 'Pediatrician consultation recommended',
    consultNo: 'No threshold alerts; continue routine tracking',
    consultReasonsTitle: 'Key Observations',
    consultReasons: {
      height_below_p3: 'Height is below the 3rd percentile (P3).',
      height_above_p97: 'Height is above the 97th percentile (P97).',
      bmi_below_p3: 'BMI-for-age is below the 3rd percentile (P3).',
      bmi_above_p97: 'BMI-for-age is above the 97th percentile (P97).',
      bmi_overweight_p75_p97: 'BMI-for-age is in the overweight attention range (~P85–P97).',
      slow_height_velocity: 'Annualized height velocity from history appears slower than age reference.',
    },
    refTableTitle: 'Age & Sex Reference Percentiles (Approximate)',
    refTableSubtitle: (gender, ageText) =>
      `${gender === 'male' ? 'Boy' : 'Girl'} · ${ageText} · Compiled from public pediatric growth references`,
    refColMetric: 'Metric',
    refColCurrent: 'Measured',
    refColBand: 'Percentile Band',
    metricHeight: 'Height (cm)',
    metricWeight: 'Weight (kg)',
    metricBmi: 'BMI (kg/m²)',
    chartsTitle: 'Height & Weight Growth Curves (SVG Percentile Bands)',
    chartsZeroHistoryNote: 'No past records: chart displays only the single current measurement dot.',
    chartsWithHistoryNote: n => `Connected ${n} past record(s) with today’s measurement to visualize percentile tracking.`,
    chartHeightTitle: 'Height-for-Age Curve (cm)',
    chartWeightTitle: 'Weight-for-Age Curve (kg)',
    chartOverlayProjection: 'Overlay 1-year projected range on chart',
    chartLegendBandOuter: 'P3–P97 Band',
    chartLegendBandInner: 'P25–P75 Band',
    chartLegendP50: 'P50 Median',
    chartLegendMeasured: 'Measured',
    chartLegendProjection: '1-Yr Forecast',
    chartCurrentBadge: 'Now',
    ageAxisShort: m => (m >= 24 ? `${Math.round((m / 12) * 10) / 10}y` : `${Math.round(m)}m`),
    projectionTitle: '1-Year Growth Forecast Range',
    projectionSubtitle: (monthsSpan, capped) =>
      capped
        ? `Approaching adult height plateau (~${monthsSpan} mo remaining to 19y reference)`
        : 'Projected range 12 months ahead based on current growth trajectory',
    projectionHeightLabel: 'Projected Height in 1 Year',
    projectionWeightLabel: 'Projected Weight in 1 Year',
    projectionRangeLabel: (min, max) => `${min} – ${max}`,
    projectionExpectedLabel: val => `Central estimate ~${val}`,
    projectionMethodVelocity: 'Method: blended observed velocity + current percentile channel',
    projectionMethodChannel: 'Method: follows current percentile channel & age median velocity',
    observedVelocityLabel: 'Observed Annual Velocity',
    refVelocityLabel: 'Age P50 Annual Gain',
    perYearUnit: '/yr',
    disclaimerTitle: 'Medical Disclaimer & Reference Note',
    disclaimerText:
      'Reference bands are approximate values compiled from public WHO and pediatric growth distributions for educational and personal tracking only. They do not replace clinical evaluation by a qualified pediatrician. Consult a doctor if measurements fall below P3, above P97, or cross multiple percentile channels unexpectedly.',
    reportHeader: 'DevToolBox Child Growth Assessment Summary (Reference Only)',
  },
  'ja-JP': {
    presetsTitle: 'プリセットシナリオ',
    presetLabels: {
      toddler_boy: { title: '3歳男児（1年履歴あり）', subtitle: '36か月 · 96.5 cm · 14.5 kg' },
      school_girl: { title: '8歳女児（1年履歴あり）', subtitle: '8歳 · 127.5 cm · 25.2 kg' },
      teen_boy: { title: '13歳男子（履歴なし）', subtitle: '13歳 · 158.0 cm · 46.5 kg' },
    },
    resetBtn: 'リセット',
    copyReport: '評価サマリーをコピー',
    basicInputTitle: 'お子様の基本情報と今回の測定値',
    genderLabel: '性別',
    maleLabel: '男の子 / 男性',
    femaleLabel: '女の子 / 女性',
    ageLabel: '年齢',
    ageModeYears: '歳で入力 (0–18歳)',
    ageModeMonths: '月齢で入力 (0–216か月)',
    ageHintYears: '小数入力可（例: 3.5）',
    ageHintMonths: '0–216か月',
    ageUnitYears: '歳',
    ageUnitMonths: 'か月',
    currentDateLabel: '今回の測定日',
    heightLabel: '身長',
    heightUnit: 'cm',
    heightHint: '35–220 cm',
    weightLabel: '体重',
    weightUnit: 'kg',
    weightHint: '1.5–150 kg',
    historyTitle: '過去の測定記録（任意・最大6件）',
    historyCountBadge: count => `${count} / ${MAX_HISTORY_RECORDS} 件`,
    historyAddBtn: '記録を追加',
    historySampleBtn: '直近1年の例を入力',
    historyClearBtn: '履歴をクリア',
    historyEmptyHint: '履歴なし：成長曲線には今回の測定点のみを表示し、現在のパーセンタイル帯から1年後を推定します。',
    historyColDate: '測定日',
    historyColHeight: '身長 (cm)',
    historyColWeight: '体重 (kg)',
    historyDeleteAria: '記録を削除',
    errors: {
      invalid_gender: '性別（男・女）を選択してください。',
      invalid_age: '年齢は 0–18 歳または 0–216 か月の範囲で入力してください。',
      invalid_height: `身長は ${MIN_HEIGHT_CM}–${MAX_HEIGHT_CM} cm の範囲で入力してください。`,
      invalid_weight: `体重は ${MIN_WEIGHT_KG}–${MAX_WEIGHT_KG} kg の範囲で入力してください。`,
      invalid_current_date: '有効な今回の測定日を入力してください。',
      too_many_history_records: `過去の記録は最大 ${MAX_HISTORY_RECORDS} 件までです。`,
      invalid_history_date: '過去の測定日の形式が正しくありません。',
      history_date_not_before_current: '過去の測定日は今回の測定日より前の日付にしてください。',
      history_age_before_birth: '過去の測定日が年齢から逆算した出生日より前になっています。',
      duplicate_history_date: '履歴に重複した日付があります。',
      invalid_history_height: `履歴の身長は ${MIN_HEIGHT_CM}–${MAX_HEIGHT_CM} cm で入力してください。`,
      invalid_history_weight: `履歴の体重は ${MIN_WEIGHT_KG}–${MAX_WEIGHT_KG} kg で入力してください。`,
    },
    bandLabels: {
      below_p3: '< P3',
      p3_p25: 'P3 – P25',
      p25_p50: 'P25 – P50',
      p50_p75: 'P50 – P75',
      p75_p97: 'P75 – P97',
      above_p97: '> P97',
    },
    heightStatusLabels: {
      short: '低身長傾向 (< P3)',
      normal_low: '標準やや低め (P3–P25)',
      normal: '標準 (P25–P75)',
      normal_high: '標準やや高め (P75–P97)',
      tall: '高身長傾向 (> P97)',
    },
    bmiStatusLabels: {
      underweight: 'やせ傾向 (< P3)',
      normal_lean: '標準やや細身 (P3–P25)',
      normal: '標準・バランス良好',
      overweight: '過体重・肥満傾向',
      obese: '顕著な肥満傾向 (> P97)',
    },
    overallLabels: {
      normal: {
        title: '発育基準範囲内（正常）',
        badge: '標準範囲',
        desc: '身長・BMI ともに同年齢・同性の標準参考範囲内です。バランスの良い食事・睡眠・運動を心がけ、定期的な記録を続けましょう。',
      },
      short_alert: {
        title: '身長が P3 未満です（低身長の目安）',
        badge: '身長低め (<P3)',
        desc: '身長が第3パーセンタイルを下回っています。成長速度の低下が続く場合は小児科でご相談ください。',
      },
      tall_note: {
        title: '身長が P97 を超えています（高身長の目安）',
        badge: '身長高め (>P97)',
        desc: '身長が第97パーセンタイルを上回っています。体質によることも多いですが、急激な伸びがある場合は小児科へご相談ください。',
      },
      underweight_alert: {
        title: '体重・BMI がやせ傾向です',
        badge: 'やせ傾向',
        desc: '年齢別 BMI が第3パーセンタイル未満です。栄養状態や体重増加ペースについて小児科でご相談をおすすめします。',
      },
      overweight_alert: {
        title: '体重・BMI が高め・肥満傾向です',
        badge: '肥満傾向',
        desc: '年齢別 BMI が高めの範囲にあります。食生活や活動習慣の見直しとともに、必要に応じて小児科へご相談ください。',
      },
      mixed_alert: {
        title: '複数の指標が標準帯から外れています',
        badge: '小児科相談推奨',
        desc: '身長と BMI の両方に注意が必要な範囲が見られます。成長記録を持参のうえ小児科医へご相談ください。',
      },
    },
    kpiHeightTitle: '身長パーセンタイル',
    kpiWeightTitle: '体重パーセンタイル',
    kpiBmiTitle: 'BMI・体型評価',
    kpiOverallTitle: '総合発育判定',
    approxPercentile: p => `約 P${p}`,
    medianRefText: val => `同年齢中央値 P50: ${val}`,
    consultYes: '小児科医への相談をおすすめします',
    consultNo: '大きな警戒値なし・継続して経過観察',
    consultReasonsTitle: '注目ポイント',
    consultReasons: {
      height_below_p3: '身長が同年齢の第3パーセンタイル（P3）を下回っています。',
      height_above_p97: '身長が同年齢の第97パーセンタイル（P97）を上回っています。',
      bmi_below_p3: '年齢別 BMI が第3パーセンタイル（P3）を下回っています。',
      bmi_above_p97: '年齢別 BMI が第97パーセンタイル（P97）を上回っています。',
      bmi_overweight_p75_p97: '年齢別 BMI が過体重の注意域（約 P85–P97）にあります。',
      slow_height_velocity: '履歴から算出した年間伸び率が年齢参考値より緩やかです。',
    },
    refTableTitle: '同年齢・同性 パーセンタイル参考値（近似基準）',
    refTableSubtitle: (gender, ageText) =>
      `${gender === 'male' ? '男児' : '女児'} · ${ageText} · 公開小児成長基準をもとにした近似値`,
    refColMetric: '指標',
    refColCurrent: '今回の測定値',
    refColBand: 'パーセンタイル帯',
    metricHeight: '身長 (cm)',
    metricWeight: '体重 (kg)',
    metricBmi: 'BMI (kg/m²)',
    chartsTitle: '身長・体重 成長曲線（SVG 参考帯付き）',
    chartsZeroHistoryNote: '履歴データなし：今回の測定点（1点のみ）をプロットしています。',
    chartsWithHistoryNote: n => `過去 ${n} 件と今回の測定点を結び、成長チャネルの推移を表示しています。`,
    chartHeightTitle: '年齢別 身長成長曲線 (cm)',
    chartWeightTitle: '年齢別 体重成長曲線 (kg)',
    chartOverlayProjection: '1年後の推定レンジをグラフに重ねて表示',
    chartLegendBandOuter: 'P3–P97 帯',
    chartLegendBandInner: 'P25–P75 帯',
    chartLegendP50: 'P50 中央値',
    chartLegendMeasured: '実測点',
    chartLegendProjection: '1年後推定',
    chartCurrentBadge: '今回',
    ageAxisShort: m => (m >= 24 ? `${Math.round((m / 12) * 10) / 10}歳` : `${Math.round(m)}か月`),
    projectionTitle: '今後1年間の成長推定レンジ',
    projectionSubtitle: (monthsSpan, capped) =>
      capped
        ? `成人身長域まで約 ${monthsSpan} か月のため、19歳基準までの推定値です`
        : '現在の成長速度・チャネルに基づく12か月後の推定',
    projectionHeightLabel: '1年後の推定身長レンジ',
    projectionWeightLabel: '1年後の推定体重レンジ',
    projectionRangeLabel: (min, max) => `${min} 〜 ${max}`,
    projectionExpectedLabel: val => `中心推定 約 ${val}`,
    projectionMethodVelocity: '算出：過去履歴の実測成長速度と現在チャネルを組み合わせ推定',
    projectionMethodChannel: '算出：履歴がないため現在パーセンタイル帯の基準成長速度で推定',
    observedVelocityLabel: '実測換算 年間伸び率',
    refVelocityLabel: '同年齢 P50 年間基準増分',
    perYearUnit: '/年',
    disclaimerTitle: '医療免責事項・参考データについて',
    disclaimerText:
      '本ツールの基準値は WHO 等の公開成長基準をもとにした近似参考値であり、医師の診断に代わるものではありません。P3 未満・P97 超、急激な成長曲線の逸脱がある場合は小児科医にご相談ください。',
    reportHeader: 'DevToolBox 小児成長・発育評価サマリー（参考情報）',
  },
}

function formatAgeText(ageMonths: number, language: Language): string {
  if (ageMonths < 24) {
    if (language === 'zh-CN') return `${ageMonths} 月龄`
    if (language === 'ja-JP') return `${ageMonths} か月`
    return `${ageMonths} mo`
  }
  const years = Math.floor(ageMonths / 12)
  const remMonths = Math.round(ageMonths % 12)
  if (remMonths === 0) {
    if (language === 'zh-CN') return `${years} 岁`
    if (language === 'ja-JP') return `${years} 歳`
    return `${years} yrs`
  }
  if (language === 'zh-CN') return `${years} 岁 ${remMonths} 个月`
  if (language === 'ja-JP') return `${years} 歳 ${remMonths} か月`
  return `${years}y ${remMonths}m`
}

export default function ChildGrowthAssessmentCalculator() {
  const { language } = useI18n()
  const ui = UI_COPY[language]

  const todayIso = useMemo(() => formatDateIso(new Date()), [])

  const [gender, setGender] = useState<ChildGender>(DEFAULT_PRESET.gender)
  const [ageMode, setAgeMode] = useState<AgeInputMode>(DEFAULT_PRESET.ageMode)
  const [ageValue, setAgeValue] = useState<string>(DEFAULT_PRESET.ageValue)
  const [heightCm, setHeightCm] = useState<string>(DEFAULT_PRESET.heightCm)
  const [weightKg, setWeightKg] = useState<string>(DEFAULT_PRESET.weightKg)
  const [currentDate, setCurrentDate] = useState<string>(todayIso)
  const [history, setHistory] = useState<HistoryRecordRawInput[]>(() =>
    buildSampleHistoryForPreset(DEFAULT_PRESET, todayIso)
  )
  const [overlayProjection, setOverlayProjection] = useState<boolean>(false)

  const result = useMemo(
    () =>
      parseAndAssessChildGrowth({
        gender,
        ageMode,
        ageValue,
        heightCm,
        weightKg,
        currentDate,
        history,
      }),
    [gender, ageMode, ageValue, heightCm, weightKg, currentDate, history]
  )

  const applyPreset = (preset: GrowthScenarioPreset) => {
    setGender(preset.gender)
    setAgeMode(preset.ageMode)
    setAgeValue(preset.ageValue)
    setHeightCm(preset.heightCm)
    setWeightKg(preset.weightKg)
    setCurrentDate(todayIso)
    setHistory(buildSampleHistoryForPreset(preset, todayIso))
  }

  const handleAgeModeSwitch = (nextMode: AgeInputMode) => {
    if (nextMode === ageMode) return
    const num = Number(ageValue)
    if (Number.isFinite(num) && ageValue.trim() !== '') {
      if (nextMode === 'months') {
        setAgeValue(String(Math.round(num * 12 * 10) / 10))
      } else {
        setAgeValue(String(Math.round((num / 12) * 10) / 10))
      }
    }
    setAgeMode(nextMode)
  }

  const handleQuickAge = (chip: (typeof QUICK_AGE_CHIPS)[number]) => {
    setAgeMode(chip.mode)
    setAgeValue(chip.value)
  }

  const handleAddHistory = () => {
    if (history.length >= MAX_HISTORY_RECORDS) return
    const usedDates = new Set([currentDate, ...history.map(h => h.date)])
    let candidateDate = shiftDateByMonths(currentDate, -(history.length + 1) * 3)
    let step = 1
    while (usedDates.has(candidateDate) && step < 24) {
      candidateDate = shiftDateByMonths(currentDate, -(history.length + 1 + step) * 2)
      step++
    }
    setHistory(prev => [
      ...prev,
      {
        id: `rec-${Date.now()}-${prev.length + 1}`,
        date: candidateDate,
        heightCm: '',
        weightKg: '',
      },
    ])
  }

  const handleFillSampleHistory = () => {
    const curAgeM =
      ageMode === 'months' ? Number(ageValue) : Number(ageValue) * 12
    const safeAgeM = Number.isFinite(curAgeM) ? Math.max(4, Math.min(216, curAgeM)) : 36
    const pseudoPreset: GrowthScenarioPreset = {
      id: 'toddler_boy',
      gender,
      ageMode: 'months',
      ageValue: String(safeAgeM),
      heightCm: Number.isFinite(Number(heightCm)) && Number(heightCm) > 0 ? heightCm : '96',
      weightKg: Number.isFinite(Number(weightKg)) && Number(weightKg) > 0 ? weightKg : '14.5',
      includeSampleHistory: true,
    }
    setHistory(buildSampleHistoryForPreset(pseudoPreset, currentDate))
  }

  const handleUpdateHistory = (
    id: string,
    field: 'date' | 'heightCm' | 'weightKg',
    val: string
  ) => {
    setHistory(prev =>
      prev.map(item => (item.id === id ? { ...item, [field]: val } : item))
    )
  }

  const handleRemoveHistory = (id: string) => {
    setHistory(prev => prev.filter(item => item.id !== id))
  }

  const copySummaryText = useMemo(() => {
    if (!result.ok) return ''
    const d = result.data
    const ageText = formatAgeText(d.ageMonths, language)
    const lines = [
      ui.reportHeader,
      `${ui.genderLabel}: ${d.gender === 'male' ? ui.maleLabel : ui.femaleLabel} | ${ui.ageLabel}: ${ageText} | ${ui.currentDateLabel}: ${d.currentDate}`,
      `${ui.metricHeight}: ${d.heightCm} cm (${ui.bandLabels[d.heightBand]}, ${ui.approxPercentile(d.heightApproxPercentile)})`,
      `${ui.metricWeight}: ${d.weightKg} kg (${ui.bandLabels[d.weightBand]}, ${ui.approxPercentile(d.weightApproxPercentile)})`,
      `${ui.metricBmi}: ${d.bmi} kg/m² (${ui.bandLabels[d.bmiBand]}, ${ui.bmiStatusLabels[d.bmiStatus]})`,
      `${ui.kpiOverallTitle}: ${ui.overallLabels[d.overallConclusion].title}`,
      `${ui.projectionHeightLabel}: ${d.oneYearProjection.projectedHeightMinCm}–${d.oneYearProjection.projectedHeightMaxCm} cm`,
      `${ui.projectionWeightLabel}: ${d.oneYearProjection.projectedWeightMinKg}–${d.oneYearProjection.projectedWeightMaxKg} kg`,
      ui.disclaimerText,
    ]
    return lines.join('\n')
  }, [result, language, ui])

  const errCode = 'error' in result ? result.error : null
  const errRecordId = 'error' in result ? result.errorRecordId : undefined
  const data = 'data' in result ? result.data : null

  const overallColors: Record<OverallGrowthConclusion, string> = {
    normal:
      'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/25 text-emerald-800 dark:text-emerald-200',
    short_alert:
      'border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/25 text-amber-800 dark:text-amber-200',
    tall_note:
      'border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/25 text-blue-800 dark:text-blue-200',
    underweight_alert:
      'border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/25 text-amber-800 dark:text-amber-200',
    overweight_alert:
      'border-orange-200 dark:border-orange-900/60 bg-orange-50/70 dark:bg-orange-950/25 text-orange-800 dark:text-orange-200',
    mixed_alert:
      'border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/25 text-red-800 dark:text-red-200',
  }

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Presets & Actions */}
        <div className="card p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-gray-600 dark:text-gray-300 flex items-center gap-1.5">
              <Baby className="w-4 h-4 text-brand-500" />
              {ui.presetsTitle}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => applyPreset(DEFAULT_PRESET)}
                className="btn-secondary btn-sm"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {ui.resetBtn}
              </button>
              {data && <CopyButton text={copySummaryText} label={ui.copyReport} />}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {GROWTH_SCENARIO_PRESETS.map(preset => {
              const label = ui.presetLabels[preset.id]
              const isSelected =
                gender === preset.gender &&
                ageMode === preset.ageMode &&
                ageValue === preset.ageValue &&
                heightCm === preset.heightCm &&
                weightKg === preset.weightKg
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    isSelected
                      ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/30 ring-1 ring-brand-500/30'
                      : 'border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-900/40 hover:border-gray-300 dark:hover:border-gray-700'
                  }`}
                >
                  <div className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                    {label.title}
                  </div>
                  <div className="text-[11px] font-mono text-gray-500 dark:text-gray-400 mt-0.5">
                    {label.subtitle}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Inputs Card */}
        <div className="card p-5 sm:p-6 space-y-5">
          <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <Ruler className="w-4 h-4 text-brand-500" />
            <span>{ui.basicInputTitle}</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Gender */}
            <div>
              <label className="label text-xs">{ui.genderLabel}</label>
              <div className="grid grid-cols-2 gap-2">
                {(['male', 'female'] as const).map(g => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGender(g)}
                    aria-pressed={gender === g}
                    className={`py-2 px-3 rounded-lg text-sm font-medium border transition-colors ${
                      gender === g
                        ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                        : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                  >
                    {g === 'male' ? ui.maleLabel : ui.femaleLabel}
                  </button>
                ))}
              </div>
            </div>

            {/* Age & Mode */}
            <div className="md:col-span-2 lg:col-span-2 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="cg-age-input" className="label text-xs mb-0">
                  {ui.ageLabel} ({ageMode === 'years' ? ui.ageUnitYears : ui.ageUnitMonths})
                </label>
                <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 p-0.5 bg-gray-50 dark:bg-gray-900">
                  <button
                    type="button"
                    onClick={() => handleAgeModeSwitch('years')}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                      ageMode === 'years'
                        ? 'bg-white dark:bg-gray-800 text-brand-600 dark:text-brand-400 shadow-sm'
                        : 'text-gray-500 dark:text-gray-400'
                    }`}
                  >
                    {ui.ageModeYears}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAgeModeSwitch('months')}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                      ageMode === 'months'
                        ? 'bg-white dark:bg-gray-800 text-brand-600 dark:text-brand-400 shadow-sm'
                        : 'text-gray-500 dark:text-gray-400'
                    }`}
                  >
                    {ui.ageModeMonths}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  id="cg-age-input"
                  type="number"
                  min={ageMode === 'years' ? MIN_AGE_YEARS : MIN_AGE_MONTHS}
                  max={ageMode === 'years' ? MAX_AGE_YEARS : MAX_AGE_MONTHS}
                  step={ageMode === 'years' ? 0.5 : 1}
                  value={ageValue}
                  onChange={e => setAgeValue(e.target.value)}
                  className={`input-field font-mono w-36 ${
                    errCode === 'invalid_age'
                      ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                      : ''
                  }`}
                />
                <span className="text-xs text-gray-400 dark:text-gray-500">
                  {ageMode === 'years' ? ui.ageHintYears : ui.ageHintMonths}
                </span>
                <div className="flex flex-wrap gap-1.5 ml-auto">
                  {QUICK_AGE_CHIPS.map(chip => {
                    const active =
                      data?.ageMonths !== undefined &&
                      Math.abs(data.ageMonths - chip.months) < 0.1
                    return (
                      <button
                        key={chip.months}
                        type="button"
                        onClick={() => handleQuickAge(chip)}
                        className={`px-2 py-1 text-[11px] font-mono rounded-md border transition-colors ${
                          active
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300 font-semibold'
                            : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:border-gray-300'
                        }`}
                      >
                        {formatAgeText(chip.months, language)}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Height */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="cg-height" className="label text-xs mb-0">
                  {ui.heightLabel} ({ui.heightUnit})
                </label>
                <span className="text-[11px] text-gray-400 dark:text-gray-500">
                  {ui.heightHint}
                </span>
              </div>
              <input
                id="cg-height"
                type="number"
                min={MIN_HEIGHT_CM}
                max={MAX_HEIGHT_CM}
                step={0.1}
                value={heightCm}
                onChange={e => setHeightCm(e.target.value)}
                className={`input-field font-mono ${
                  errCode === 'invalid_height'
                    ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                    : ''
                }`}
              />
            </div>

            {/* Weight */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="cg-weight" className="label text-xs mb-0">
                  {ui.weightLabel} ({ui.weightUnit})
                </label>
                <span className="text-[11px] text-gray-400 dark:text-gray-500">
                  {ui.weightHint}
                </span>
              </div>
              <input
                id="cg-weight"
                type="number"
                min={MIN_WEIGHT_KG}
                max={MAX_WEIGHT_KG}
                step={0.1}
                value={weightKg}
                onChange={e => setWeightKg(e.target.value)}
                className={`input-field font-mono ${
                  errCode === 'invalid_weight'
                    ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                    : ''
                }`}
              />
            </div>

            {/* Current Measurement Date */}
            <div>
              <label htmlFor="cg-current-date" className="label text-xs">
                {ui.currentDateLabel}
              </label>
              <div className="relative">
                <input
                  id="cg-current-date"
                  type="date"
                  value={currentDate}
                  onChange={e => setCurrentDate(e.target.value)}
                  className={`input-field font-mono ${
                    errCode === 'invalid_current_date'
                      ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                      : ''
                  }`}
                />
              </div>
            </div>
          </div>

          {/* Optional History Records */}
          <div className="pt-4 border-t border-gray-100 dark:border-gray-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-emerald-500" />
                <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                  {ui.historyTitle}
                </span>
                <span className="badge bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 font-mono">
                  {ui.historyCountBadge(history.length)}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleFillSampleHistory}
                  className="btn-secondary btn-sm"
                >
                  {ui.historySampleBtn}
                </button>
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setHistory([])}
                    className="btn-ghost btn-sm text-gray-500"
                  >
                    {ui.historyClearBtn}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleAddHistory}
                  disabled={history.length >= MAX_HISTORY_RECORDS}
                  className="btn-primary btn-sm"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {ui.historyAddBtn}
                </button>
              </div>
            </div>

            {history.length === 0 ? (
              <p className="text-xs text-gray-500 dark:text-gray-400 bg-gray-50/70 dark:bg-gray-900/40 rounded-lg px-3 py-2.5 border border-dashed border-gray-200 dark:border-gray-800">
                {ui.historyEmptyHint}
              </p>
            ) : (
              <div className="space-y-2">
                <div className="hidden sm:grid sm:grid-cols-12 gap-2 px-2 text-[11px] font-medium text-gray-500 dark:text-gray-400">
                  <div className="sm:col-span-4">{ui.historyColDate}</div>
                  <div className="sm:col-span-3">{ui.historyColHeight}</div>
                  <div className="sm:col-span-3">{ui.historyColWeight}</div>
                  <div className="sm:col-span-2" />
                </div>
                {history.map((item, idx) => {
                  const rowHasErr = errRecordId === item.id
                  return (
                    <div
                      key={item.id}
                      className={`grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2 rounded-lg border ${
                        rowHasErr
                          ? 'border-red-400 bg-red-50/40 dark:bg-red-950/20'
                          : 'border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/30'
                      }`}
                    >
                      <div className="sm:col-span-4 flex items-center gap-2">
                        <span className="text-[11px] font-mono text-gray-400 w-4">
                          #{idx + 1}
                        </span>
                        <input
                          type="date"
                          value={item.date}
                          aria-label={`${ui.historyColDate} #${idx + 1}`}
                          onChange={e =>
                            handleUpdateHistory(item.id, 'date', e.target.value)
                          }
                          className="input-field font-mono text-xs py-1.5"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <input
                          type="number"
                          step={0.1}
                          min={MIN_HEIGHT_CM}
                          max={MAX_HEIGHT_CM}
                          placeholder={ui.historyColHeight}
                          aria-label={`${ui.historyColHeight} #${idx + 1}`}
                          value={item.heightCm}
                          onChange={e =>
                            handleUpdateHistory(item.id, 'heightCm', e.target.value)
                          }
                          className="input-field font-mono text-xs py-1.5"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <input
                          type="number"
                          step={0.1}
                          min={MIN_WEIGHT_KG}
                          max={MAX_WEIGHT_KG}
                          placeholder={ui.historyColWeight}
                          aria-label={`${ui.historyColWeight} #${idx + 1}`}
                          value={item.weightKg}
                          onChange={e =>
                            handleUpdateHistory(item.id, 'weightKg', e.target.value)
                          }
                          className="input-field font-mono text-xs py-1.5"
                        />
                      </div>
                      <div className="sm:col-span-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleRemoveHistory(item.id)}
                          aria-label={ui.historyDeleteAria}
                          className="btn-icon text-gray-400 hover:text-red-500"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Validation Error Alert */}
        {errCode && (
          <div
            role="alert"
            className="card p-4 border-red-300 dark:border-red-900 bg-red-50/70 dark:bg-red-950/30 flex items-center gap-3 text-sm text-red-700 dark:text-red-300"
          >
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <span>{ui.errors[errCode]}</span>
          </div>
        )}

        {/* Assessment Outputs */}
        {data && (
          <>
            {/* Top 4 KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Height KPI */}
              <div className="card p-4 sm:p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                    <Ruler className="w-3.5 h-3.5 text-brand-500" />
                    {ui.kpiHeightTitle}
                  </span>
                  <span className="badge bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 font-mono">
                    {ui.bandLabels[data.heightBand]}
                  </span>
                </div>
                <div className="text-2xl font-extrabold font-mono text-gray-900 dark:text-gray-100">
                  {data.heightCm}{' '}
                  <span className="text-sm font-normal text-gray-500">cm</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-brand-600 dark:text-brand-400">
                    {ui.heightStatusLabels[data.heightStatus]}
                  </span>
                  <span className="font-mono text-gray-500 dark:text-gray-400">
                    {ui.approxPercentile(data.heightApproxPercentile)}
                  </span>
                </div>
                <p className="text-[11px] text-gray-400 dark:text-gray-500 font-mono">
                  {ui.medianRefText(`${data.heightRef.p50.toFixed(1)} cm`)}
                </p>
              </div>

              {/* Weight KPI */}
              <div className="card p-4 sm:p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                    <Scale className="w-3.5 h-3.5 text-emerald-500" />
                    {ui.kpiWeightTitle}
                  </span>
                  <span className="badge bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-mono">
                    {ui.bandLabels[data.weightBand]}
                  </span>
                </div>
                <div className="text-2xl font-extrabold font-mono text-gray-900 dark:text-gray-100">
                  {data.weightKg}{' '}
                  <span className="text-sm font-normal text-gray-500">kg</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-emerald-600 dark:text-emerald-400">
                    {ui.bandLabels[data.weightBand]}
                  </span>
                  <span className="font-mono text-gray-500 dark:text-gray-400">
                    {ui.approxPercentile(data.weightApproxPercentile)}
                  </span>
                </div>
                <p className="text-[11px] text-gray-400 dark:text-gray-500 font-mono">
                  {ui.medianRefText(`${data.weightRef.p50.toFixed(1)} kg`)}
                </p>
              </div>

              {/* BMI KPI */}
              <div className="card p-4 sm:p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-indigo-500" />
                    {ui.kpiBmiTitle}
                  </span>
                  <span className="badge bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 font-mono">
                    {ui.bandLabels[data.bmiBand]}
                  </span>
                </div>
                <div className="text-2xl font-extrabold font-mono text-gray-900 dark:text-gray-100">
                  {data.bmi.toFixed(1)}{' '}
                  <span className="text-sm font-normal text-gray-500">kg/m²</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-indigo-600 dark:text-indigo-400">
                    {ui.bmiStatusLabels[data.bmiStatus]}
                  </span>
                  <span className="font-mono text-gray-500 dark:text-gray-400">
                    {ui.approxPercentile(data.bmiApproxPercentile)}
                  </span>
                </div>
                <p className="text-[11px] text-gray-400 dark:text-gray-500 font-mono">
                  {ui.medianRefText(`${data.bmiRef.p50.toFixed(1)}`)}
                </p>
              </div>

              {/* Overall Conclusion KPI */}
              <div className={`card p-4 sm:p-5 space-y-2 border ${overallColors[data.overallConclusion]}`}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold flex items-center gap-1.5">
                    {data.needsPediatricConsult ? (
                      <AlertTriangle className="w-3.5 h-3.5" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                    {ui.kpiOverallTitle}
                  </span>
                  <span className="badge bg-white/70 dark:bg-black/30 font-semibold">
                    {ui.overallLabels[data.overallConclusion].badge}
                  </span>
                </div>
                <div className="text-sm font-bold leading-snug">
                  {ui.overallLabels[data.overallConclusion].title}
                </div>
                <p className="text-xs opacity-90 leading-relaxed">
                  {data.needsPediatricConsult ? ui.consultYes : ui.consultNo}
                </p>
              </div>
            </div>

            {/* Detailed Conclusion & Pediatric Consult Reasons */}
            <div className="card p-4 sm:p-5 space-y-3">
              <div className="flex items-start gap-3">
                <Stethoscope className="w-5 h-5 text-brand-500 flex-shrink-0 mt-0.5" />
                <div className="space-y-1.5">
                  <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                    {ui.overallLabels[data.overallConclusion].desc}
                  </p>
                  {data.consultReasons.length > 0 && (
                    <div className="pt-1">
                      <div className="text-xs font-semibold text-amber-700 dark:text-amber-300 mb-1">
                        {ui.consultReasonsTitle}
                      </div>
                      <ul className="list-disc list-inside space-y-0.5 text-xs text-amber-800 dark:text-amber-200/90">
                        {data.consultReasons.map(reason => (
                          <li key={reason}>{ui.consultReasons[reason]}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Age & Sex Percentile Reference Table */}
            <div className="card p-5 sm:p-6 space-y-3">
              <div>
                <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  {ui.refTableTitle}
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.refTableSubtitle(data.gender, formatAgeText(data.ageMonths, language))}
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-4 font-medium">{ui.refColMetric}</th>
                      <th className="py-2 px-3 font-medium text-right">{ui.refColCurrent}</th>
                      <th className="py-2 px-3 font-medium text-right">P3</th>
                      <th className="py-2 px-3 font-medium text-right">P25</th>
                      <th className="py-2 px-3 font-medium text-right">P50</th>
                      <th className="py-2 px-3 font-medium text-right">P75</th>
                      <th className="py-2 px-3 font-medium text-right">P97</th>
                      <th className="py-2 pl-3 font-medium text-right">{ui.refColBand}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80 font-mono text-xs">
                    <tr>
                      <td className="py-2.5 pr-4 font-sans font-medium text-gray-800 dark:text-gray-200">
                        {ui.metricHeight}
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-brand-600 dark:text-brand-400">
                        {data.heightCm.toFixed(1)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-gray-500">{data.heightRef.p3.toFixed(1)}</td>
                      <td className="py-2.5 px-3 text-right text-gray-500">{data.heightRef.p25.toFixed(1)}</td>
                      <td className="py-2.5 px-3 text-right font-semibold text-gray-800 dark:text-gray-200">
                        {data.heightRef.p50.toFixed(1)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-gray-500">{data.heightRef.p75.toFixed(1)}</td>
                      <td className="py-2.5 px-3 text-right text-gray-500">{data.heightRef.p97.toFixed(1)}</td>
                      <td className="py-2.5 pl-3 text-right font-semibold text-brand-600 dark:text-brand-400">
                        {ui.bandLabels[data.heightBand]}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 font-sans font-medium text-gray-800 dark:text-gray-200">
                        {ui.metricWeight}
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-emerald-600 dark:text-emerald-400">
                        {data.weightKg.toFixed(1)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-gray-500">{data.weightRef.p3.toFixed(1)}</td>
                      <td className="py-2.5 px-3 text-right text-gray-500">{data.weightRef.p25.toFixed(1)}</td>
                      <td className="py-2.5 px-3 text-right font-semibold text-gray-800 dark:text-gray-200">
                        {data.weightRef.p50.toFixed(1)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-gray-500">{data.weightRef.p75.toFixed(1)}</td>
                      <td className="py-2.5 px-3 text-right text-gray-500">{data.weightRef.p97.toFixed(1)}</td>
                      <td className="py-2.5 pl-3 text-right font-semibold text-emerald-600 dark:text-emerald-400">
                        {ui.bandLabels[data.weightBand]}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2.5 pr-4 font-sans font-medium text-gray-800 dark:text-gray-200">
                        {ui.metricBmi}
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-indigo-600 dark:text-indigo-400">
                        {data.bmi.toFixed(1)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-gray-500">{data.bmiRef.p3.toFixed(1)}</td>
                      <td className="py-2.5 px-3 text-right text-gray-500">{data.bmiRef.p25.toFixed(1)}</td>
                      <td className="py-2.5 px-3 text-right font-semibold text-gray-800 dark:text-gray-200">
                        {data.bmiRef.p50.toFixed(1)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-gray-500">{data.bmiRef.p75.toFixed(1)}</td>
                      <td className="py-2.5 px-3 text-right text-gray-500">{data.bmiRef.p97.toFixed(1)}</td>
                      <td className="py-2.5 pl-3 text-right font-semibold text-indigo-600 dark:text-indigo-400">
                        {ui.bandLabels[data.bmiBand]}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Growth Curves Section (Height & Weight SVG Charts) */}
            <div className="card p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                    <LineChart className="w-4 h-4 text-brand-500" />
                    <span>{ui.chartsTitle}</span>
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {data.measuredPoints.length <= 1
                      ? ui.chartsZeroHistoryNote
                      : ui.chartsWithHistoryNote(data.measuredPoints.length - 1)}
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={overlayProjection}
                    onChange={e => setOverlayProjection(e.target.checked)}
                    className="rounded border-gray-300 text-brand-600 focus:ring-brand-500"
                  />
                  <span>{ui.chartOverlayProjection}</span>
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-emerald-500/15 border border-emerald-500/40" />
                  {ui.chartLegendBandOuter}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-emerald-500/30" />
                  {ui.chartLegendBandInner}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 border-t-2 border-dashed border-emerald-600" />
                  {ui.chartLegendP50}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-brand-600" />
                  {ui.chartLegendMeasured}
                </span>
                {overlayProjection && (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-2 rounded-sm bg-amber-500/20 border border-dashed border-amber-500" />
                    {ui.chartLegendProjection}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="rounded-xl border border-gray-100 dark:border-gray-800 p-3 sm:p-4 bg-gray-50/40 dark:bg-gray-900/20 space-y-2">
                  <div className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                    {ui.chartHeightTitle}
                  </div>
                  <GrowthCurveSvgChart
                    metric="height"
                    unit="cm"
                    strokeColor="#4f46e5"
                    referenceCurve={data.referenceCurve}
                    measuredPoints={data.measuredPoints}
                    minAgeMonths={data.chartMinAgeMonths}
                    maxAgeMonths={data.chartMaxAgeMonths}
                    projection={
                      overlayProjection
                        ? {
                            targetAgeMonths: data.oneYearProjection.targetAgeMonths,
                            minVal: data.oneYearProjection.projectedHeightMinCm,
                            expectedVal: data.oneYearProjection.projectedHeightExpectedCm,
                            maxVal: data.oneYearProjection.projectedHeightMaxCm,
                          }
                        : null
                    }
                    formatAgeTick={ui.ageAxisShort}
                    currentBadge={ui.chartCurrentBadge}
                    ariaLabel={ui.chartHeightTitle}
                  />
                </div>

                <div className="rounded-xl border border-gray-100 dark:border-gray-800 p-3 sm:p-4 bg-gray-50/40 dark:bg-gray-900/20 space-y-2">
                  <div className="text-xs font-semibold text-gray-800 dark:text-gray-200">
                    {ui.chartWeightTitle}
                  </div>
                  <GrowthCurveSvgChart
                    metric="weight"
                    unit="kg"
                    strokeColor="#0284c7"
                    referenceCurve={data.referenceCurve}
                    measuredPoints={data.measuredPoints}
                    minAgeMonths={data.chartMinAgeMonths}
                    maxAgeMonths={data.chartMaxAgeMonths}
                    projection={
                      overlayProjection
                        ? {
                            targetAgeMonths: data.oneYearProjection.targetAgeMonths,
                            minVal: data.oneYearProjection.projectedWeightMinKg,
                            expectedVal: data.oneYearProjection.projectedWeightExpectedKg,
                            maxVal: data.oneYearProjection.projectedWeightMaxKg,
                          }
                        : null
                    }
                    formatAgeTick={ui.ageAxisShort}
                    currentBadge={ui.chartCurrentBadge}
                    ariaLabel={ui.chartWeightTitle}
                  />
                </div>
              </div>
            </div>

            {/* 1-Year Growth Forecast */}
            <div className="card p-5 sm:p-6 space-y-4">
              <div>
                <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-amber-500" />
                  <span>{ui.projectionTitle}</span>
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.projectionSubtitle(
                    data.oneYearProjection.projectionSpanMonths,
                    data.oneYearProjection.cappedAtAdultEdge
                  )}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl border border-gray-200 dark:border-gray-800 p-4 space-y-2">
                  <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {ui.projectionHeightLabel}
                  </div>
                  <div className="text-xl font-extrabold font-mono text-brand-600 dark:text-brand-400">
                    {ui.projectionRangeLabel(
                      data.oneYearProjection.projectedHeightMinCm.toFixed(1),
                      data.oneYearProjection.projectedHeightMaxCm.toFixed(1)
                    )}{' '}
                    <span className="text-sm font-normal text-gray-500">cm</span>
                  </div>
                  <div className="text-xs text-gray-600 dark:text-gray-300 font-mono">
                    {ui.projectionExpectedLabel(
                      `${data.oneYearProjection.projectedHeightExpectedCm.toFixed(1)} cm`
                    )}
                  </div>
                  <div className="pt-1 border-t border-gray-100 dark:border-gray-800 flex flex-wrap justify-between gap-2 text-[11px] text-gray-500 dark:text-gray-400">
                    <span>
                      {ui.refVelocityLabel}: +{data.oneYearProjection.referenceAnnualHeightGainCm.toFixed(1)} cm{ui.perYearUnit}
                    </span>
                    {data.oneYearProjection.observedAnnualHeightVelocityCm !== null && (
                      <span className="font-semibold text-brand-600 dark:text-brand-400">
                        {ui.observedVelocityLabel}:{' '}
                        {data.oneYearProjection.observedAnnualHeightVelocityCm >= 0 ? '+' : ''}
                        {data.oneYearProjection.observedAnnualHeightVelocityCm.toFixed(1)} cm{ui.perYearUnit}
                      </span>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-gray-200 dark:border-gray-800 p-4 space-y-2">
                  <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {ui.projectionWeightLabel}
                  </div>
                  <div className="text-xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400">
                    {ui.projectionRangeLabel(
                      data.oneYearProjection.projectedWeightMinKg.toFixed(1),
                      data.oneYearProjection.projectedWeightMaxKg.toFixed(1)
                    )}{' '}
                    <span className="text-sm font-normal text-gray-500">kg</span>
                  </div>
                  <div className="text-xs text-gray-600 dark:text-gray-300 font-mono">
                    {ui.projectionExpectedLabel(
                      `${data.oneYearProjection.projectedWeightExpectedKg.toFixed(1)} kg`
                    )}
                  </div>
                  <div className="pt-1 border-t border-gray-100 dark:border-gray-800 flex flex-wrap justify-between gap-2 text-[11px] text-gray-500 dark:text-gray-400">
                    <span>
                      {ui.refVelocityLabel}: +{data.oneYearProjection.referenceAnnualWeightGainKg.toFixed(1)} kg{ui.perYearUnit}
                    </span>
                    {data.oneYearProjection.observedAnnualWeightVelocityKg !== null && (
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                        {ui.observedVelocityLabel}:{' '}
                        {data.oneYearProjection.observedAnnualWeightVelocityKg >= 0 ? '+' : ''}
                        {data.oneYearProjection.observedAnnualWeightVelocityKg.toFixed(1)} kg{ui.perYearUnit}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-gray-400 dark:text-gray-500">
                {data.oneYearProjection.heightMethod === 'velocity_blended'
                  ? ui.projectionMethodVelocity
                  : ui.projectionMethodChannel}
              </p>
            </div>
          </>
        )}

        {/* Medical Disclaimer */}
        <div className="card p-4 bg-gray-50/80 dark:bg-gray-900/40 flex items-start gap-3">
          <Info className="w-4 h-4 text-gray-400 flex-shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <div className="text-xs font-semibold text-gray-700 dark:text-gray-300">
              {ui.disclaimerTitle}
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
              {ui.disclaimerText}
            </p>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}

interface ProjectionOverlay {
  targetAgeMonths: number
  minVal: number
  expectedVal: number
  maxVal: number
}

interface GrowthCurveSvgChartProps {
  metric: 'height' | 'weight'
  unit: string
  strokeColor: string
  referenceCurve: GrowthCurveReferencePoint[]
  measuredPoints: GrowthMeasuredPoint[]
  minAgeMonths: number
  maxAgeMonths: number
  projection: ProjectionOverlay | null
  formatAgeTick: (months: number) => string
  currentBadge: string
  ariaLabel: string
}

function GrowthCurveSvgChart({
  metric,
  unit,
  strokeColor,
  referenceCurve,
  measuredPoints,
  minAgeMonths,
  maxAgeMonths,
  projection,
  formatAgeTick,
  currentBadge,
  ariaLabel,
}: GrowthCurveSvgChartProps) {
  const width = 540
  const height = 240
  const padLeft = 46
  const padRight = 18
  const padTop = 18
  const padBottom = 32
  const innerW = width - padLeft - padRight
  const innerH = height - padTop - padBottom

  const allValues: number[] = []
  for (const r of referenceCurve) {
    const t = r[metric]
    allValues.push(t.p3, t.p97)
  }
  for (const m of measuredPoints) {
    allValues.push(metric === 'height' ? m.heightCm : m.weightKg)
  }
  if (projection) {
    allValues.push(projection.minVal, projection.maxVal)
  }

  const rawMin = Math.min(...allValues)
  const rawMax = Math.max(...allValues)
  const rawSpan = Math.max(2, rawMax - rawMin)
  const yMin = Math.max(0, Math.floor(rawMin - rawSpan * 0.08))
  const yMax = Math.ceil(rawMax + rawSpan * 0.08)
  const ySpan = Math.max(1, yMax - yMin)

  const ageSpan = Math.max(1, maxAgeMonths - minAgeMonths)
  const toX = (ageMonths: number) =>
    padLeft + ((ageMonths - minAgeMonths) / ageSpan) * innerW
  const toY = (val: number) => padTop + ((yMax - val) / ySpan) * innerH

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map(
    r => Math.round((yMin + r * ySpan) * 10) / 10
  )

  const xTicks = [0, 0.25, 0.5, 0.75, 1].map(
    r => Math.round((minAgeMonths + r * ageSpan) * 10) / 10
  )

  const buildBandPath = (lowKey: 'p3' | 'p25', highKey: 'p97' | 'p75') => {
    if (referenceCurve.length === 0) return ''
    const upper = referenceCurve
      .map(
        (pt, idx) =>
          `${idx === 0 ? 'M' : 'L'} ${toX(pt.ageMonths).toFixed(1)},${toY(pt[metric][highKey]).toFixed(1)}`
      )
      .join(' ')
    const lower = [...referenceCurve]
      .reverse()
      .map(
        pt =>
          `L ${toX(pt.ageMonths).toFixed(1)},${toY(pt[metric][lowKey]).toFixed(1)}`
      )
      .join(' ')
    return `${upper} ${lower} Z`
  }

  const buildLinePoints = (key: 'p3' | 'p50' | 'p97') =>
    referenceCurve
      .map(pt => `${toX(pt.ageMonths).toFixed(1)},${toY(pt[metric][key]).toFixed(1)}`)
      .join(' ')

  const measuredLinePoints =
    measuredPoints.length > 1
      ? measuredPoints
          .map(
            pt =>
              `${toX(pt.ageMonths).toFixed(1)},${toY(
                metric === 'height' ? pt.heightCm : pt.weightKg
              ).toFixed(1)}`
          )
          .join(' ')
      : ''

  const currentPt = measuredPoints[measuredPoints.length - 1]
  const currentVal = metric === 'height' ? currentPt.heightCm : currentPt.weightKg

  const projectionPolygon =
    projection && currentPt
      ? `${toX(currentPt.ageMonths).toFixed(1)},${toY(currentVal).toFixed(1)} ` +
        `${toX(projection.targetAgeMonths).toFixed(1)},${toY(projection.maxVal).toFixed(1)} ` +
        `${toX(projection.targetAgeMonths).toFixed(1)},${toY(projection.minVal).toFixed(1)}`
      : ''

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="w-full h-auto select-none"
      role="img"
      aria-label={ariaLabel}
    >
      {/* Horizontal gridlines & Y axis labels */}
      {yTicks.map((val, idx) => {
        const y = toY(val)
        return (
          <g key={idx}>
            <line
              x1={padLeft}
              y1={y}
              x2={width - padRight}
              y2={y}
              stroke="currentColor"
              className="text-gray-200 dark:text-gray-800"
              strokeWidth={1}
            />
            <text
              x={padLeft - 6}
              y={y + 3}
              textAnchor="end"
              className="fill-gray-400 dark:fill-gray-500 text-[10px] font-mono"
            >
              {val}
            </text>
          </g>
        )
      })}

      {/* X axis labels */}
      {xTicks.map((ageM, idx) => {
        const x = toX(ageM)
        return (
          <text
            key={idx}
            x={x}
            y={height - 8}
            textAnchor="middle"
            className="fill-gray-400 dark:fill-gray-500 text-[10px] font-mono"
          >
            {formatAgeTick(ageM)}
          </text>
        )
      })}

      {/* P3–P97 & P25–P75 Shaded Reference Bands */}
      <path d={buildBandPath('p3', 'p97')} fill="#10b981" fillOpacity={0.1} />
      <path d={buildBandPath('p25', 'p75')} fill="#10b981" fillOpacity={0.14} />

      {/* P3, P97, P50 Reference Curves */}
      <polyline
        fill="none"
        stroke="#10b981"
        strokeOpacity={0.45}
        strokeWidth={1.2}
        strokeDasharray="3 3"
        points={buildLinePoints('p3')}
      />
      <polyline
        fill="none"
        stroke="#10b981"
        strokeOpacity={0.45}
        strokeWidth={1.2}
        strokeDasharray="3 3"
        points={buildLinePoints('p97')}
      />
      <polyline
        fill="none"
        stroke="#059669"
        strokeOpacity={0.85}
        strokeWidth={1.8}
        strokeDasharray="5 3"
        points={buildLinePoints('p50')}
      />

      {/* Optional 1-year projected cone */}
      {projection && projectionPolygon && (
        <g>
          <polygon
            points={projectionPolygon}
            fill="#f59e0b"
            fillOpacity={0.18}
            stroke="#f59e0b"
            strokeOpacity={0.6}
            strokeWidth={1}
            strokeDasharray="3 3"
          />
          <line
            x1={toX(currentPt.ageMonths)}
            y1={toY(currentVal)}
            x2={toX(projection.targetAgeMonths)}
            y2={toY(projection.expectedVal)}
            stroke="#d97706"
            strokeWidth={1.6}
            strokeDasharray="4 3"
          />
        </g>
      )}

      {/* Child's historical trajectory line (only when >1 measured points exist) */}
      {measuredLinePoints && (
        <polyline
          fill="none"
          stroke={strokeColor}
          strokeWidth={2.4}
          strokeLinecap="round"
          strokeLinejoin="round"
          points={measuredLinePoints}
        />
      )}

      {/* Measured Points */}
      {measuredPoints.map(pt => {
        const val = metric === 'height' ? pt.heightCm : pt.weightKg
        const cx = toX(pt.ageMonths)
        const cy = toY(val)
        return (
          <g key={pt.id}>
            <circle
              cx={cx}
              cy={cy}
              r={pt.isCurrent ? 5.5 : 3.8}
              fill={pt.isCurrent ? strokeColor : '#ffffff'}
              stroke={strokeColor}
              strokeWidth={2.2}
            />
            {pt.isCurrent && (
              <text
                x={Math.min(width - padRight - 4, Math.max(padLeft + 4, cx))}
                y={Math.max(padTop + 10, cy - 10)}
                textAnchor="middle"
                className="fill-gray-800 dark:fill-gray-100 text-[10px] font-mono font-bold"
              >
                {currentBadge} {val.toFixed(1)}
                {unit}
              </text>
            )}
          </g>
        )
      })}
    </svg>
  )
}
