import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  APPLICABLE_HEIGHT_MAX_CM,
  FIVE_FEET_CM,
  FIVE_FEET_INCHES,
  IDEAL_BMI_MAX,
  IDEAL_BMI_MIN,
  MAX_HEIGHT_CM,
  MAX_HEIGHT_IN,
  MAX_WEIGHT_KG,
  MAX_WEIGHT_LB,
  MIN_HEIGHT_CM,
  MIN_HEIGHT_IN,
  MIN_WEIGHT_KG,
  MIN_WEIGHT_LB,
  convertHeightValue,
  convertWeightValue,
  parseAndCalculateIdealWeight,
  type BmiCategory,
  type BmiWhoSubClass,
  type IdealWeightErrorCode,
  type IdealWeightFormulaId,
  type IdealWeightGender,
  type IdealWeightUnitSystem,
} from '../../lib/idealWeightCalculator'
import {
  Activity,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Info,
  RotateCcw,
  Ruler,
  Scale,
  Target,
  User,
  X,
} from 'lucide-react'

interface IdealWeightPreset {
  id: 'male_175' | 'female_162' | 'short_148' | 'imperial_male'
  unit: IdealWeightUnitSystem
  gender: IdealWeightGender
  height: string
  currentWeight: string
}

const PRESETS: readonly IdealWeightPreset[] = [
  { id: 'male_175', unit: 'metric', gender: 'male', height: '175', currentWeight: '72' },
  { id: 'female_162', unit: 'metric', gender: 'female', height: '162', currentWeight: '54' },
  { id: 'short_148', unit: 'metric', gender: 'female', height: '148', currentWeight: '45' },
  { id: 'imperial_male', unit: 'imperial', gender: 'male', height: '70', currentWeight: '170' },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAR_MIN_BMI = 14
const BAR_MAX_BMI = 35

const CATEGORY_STYLE: Record<
  BmiCategory,
  { text: string; bg: string; border: string; bar: string; hex: string }
> = {
  underweight: {
    text: 'text-sky-600 dark:text-sky-400',
    bg: 'bg-sky-50 dark:bg-sky-950/40',
    border: 'border-sky-200 dark:border-sky-800',
    bar: 'bg-sky-500',
    hex: '#0ea5e9',
  },
  normal: {
    text: 'text-emerald-600 dark:text-emerald-400',
    bg: 'bg-emerald-50 dark:bg-emerald-950/40',
    border: 'border-emerald-200 dark:border-emerald-800',
    bar: 'bg-emerald-500',
    hex: '#10b981',
  },
  overweight: {
    text: 'text-amber-600 dark:text-amber-400',
    bg: 'bg-amber-50 dark:bg-amber-950/40',
    border: 'border-amber-200 dark:border-amber-800',
    bar: 'bg-amber-500',
    hex: '#f59e0b',
  },
  obese: {
    text: 'text-rose-600 dark:text-rose-400',
    bg: 'bg-rose-50 dark:bg-rose-950/40',
    border: 'border-rose-200 dark:border-rose-800',
    bar: 'bg-rose-500',
    hex: '#f43f5e',
  },
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val))
}

function formatFeetInches(inches: number): string {
  const totalRounded = Math.round(inches * 10) / 10
  const feet = Math.floor(totalRounded / 12)
  const remInches = (totalRounded - feet * 12).toFixed(1)
  return `${feet}'${remInches}"`
}

function bmiToBarPercent(bmi: number): number {
  const clamped = clamp(bmi, BAR_MIN_BMI, BAR_MAX_BMI)
  return ((clamped - BAR_MIN_BMI) / (BAR_MAX_BMI - BAR_MIN_BMI)) * 100
}

function formatSigned(val: number, unitLabel: string): string {
  if (val > 0) return `+${val.toFixed(1)} ${unitLabel}`
  if (val < 0) return `${val.toFixed(1)} ${unitLabel}`
  return `0.0 ${unitLabel}`
}

export default function IdealWeightCalculator() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<IdealWeightUnitSystem>(DEFAULT_PRESET.unit)
  const [gender, setGender] = useState<IdealWeightGender>(DEFAULT_PRESET.gender)
  const [heightInput, setHeightInput] = useState<string>(DEFAULT_PRESET.height)
  const [currentWeightInput, setCurrentWeightInput] = useState<string>(
    DEFAULT_PRESET.currentWeight
  )

  const result = useMemo(
    () =>
      parseAndCalculateIdealWeight({
        unit,
        gender,
        height: heightInput,
        currentWeight: currentWeightInput,
      }),
    [unit, gender, heightInput, currentWeightInput]
  )

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        presetsLabel: 'Quick Presets',
        presetNames: {
          male_175: 'Male · 175 cm / 72 kg',
          female_162: 'Female · 162 cm / 54 kg',
          short_148: 'Female · 148 cm (< 5 ft)',
          imperial_male: 'Male · 70 in / 170 lb',
        } as Record<IdealWeightPreset['id'], string>,
        resetBtn: 'Reset',
        copyReport: 'Copy Report',
        inputTitle: 'Body Parameters',
        genderLabel: 'Biological Sex',
        genderOptions: {
          male: 'Male',
          female: 'Female',
        } as Record<IdealWeightGender, string>,
        unitLabel: 'Unit System',
        metricBtn: 'Metric (cm / kg)',
        imperialBtn: 'Imperial (in / lb)',
        heightLabel: 'Height',
        weightLabel: 'Current Weight (Optional)',
        weightPlaceholder: 'Leave blank for height-only reference',
        clearWeightBtn: 'Clear',
        heightUnitMetric: 'cm',
        heightUnitImperial: 'in',
        weightUnitMetric: 'kg',
        weightUnitImperial: 'lb',
        baseOffsetLabel: (diffIn: number) =>
          diffIn >= 0
            ? `+${diffIn.toFixed(2)} in above 5 ft (${FIVE_FEET_CM} cm)`
            : `${diffIn.toFixed(2)} in below 5 ft (${FIVE_FEET_CM} cm)`,
        healthyCardTitle: 'BMI Healthy Weight Range (WHO 18.5–24.9)',
        healthyMidLabel: 'Midpoint (BMI 21.7)',
        medianCardTitle: '4-Formula Median Ideal Weight',
        formulaSpanLabel: 'Formula Range',
        formulaMeanLabel: '4-Formula Mean',
        currentSectionTitle: 'Current Weight vs. Ideal Weight & BMI',
        deltaMedianLabel: 'Diff vs. Formula Median',
        currentBmiLabel: 'Current BMI (WHO)',
        medianEqualText: 'Matches 4-formula median',
        medianAboveText: (kg: number, lb: number, pct: number, u: IdealWeightUnitSystem) =>
          `${u === 'metric' ? `${kg} kg (${lb} lb)` : `${lb} lb (${kg} kg)`} above median (+${pct}%)`,
        medianBelowText: (kg: number, lb: number, pct: number, u: IdealWeightUnitSystem) =>
          `${u === 'metric' ? `${kg} kg (${lb} lb)` : `${lb} lb (${kg} kg)`} below median (${pct}%)`,
        bmiWithinText: 'Within BMI 18.5–24.9 healthy weight range',
        bmiBelowText: (kg: number, lb: number, u: IdealWeightUnitSystem) =>
          `${u === 'metric' ? `${kg} kg` : `${lb} lb`} below BMI 18.5 minimum`,
        bmiAboveText: (kg: number, lb: number, u: IdealWeightUnitSystem) =>
          `${u === 'metric' ? `${kg} kg` : `${lb} lb`} above BMI 24.9 maximum`,
        positionBarTitle: 'Current Weight & Formula Position Bar',
        positionNoWeightHint:
          'Enter an optional current weight on the left to plot your position on the BMI & formula scale.',
        positionCurrentTag: 'You',
        positionMedianTag: 'Median',
        belowBaseNotice: `Height is below the 5 ft (${FIVE_FEET_CM} cm / ${FIVE_FEET_INCHES} in) formula baseline. Values decrease linearly using each formula's per-inch increment as an extrapolation reference.`,
        aboveRangeNotice: `Height exceeds ${APPLICABLE_HEIGHT_MAX_CM} cm. Classic linear formulas may diverge at extreme heights; combine with BMI and body composition.`,
        tableTitle: 'Classic Ideal Weight Formulas Comparison',
        tableSub: 'All 4 formulas start from 5 ft (60 in / 152.4 cm) and adjust linearly per inch.',
        colFormula: 'Formula (Year)',
        colRule: 'Rule (5 ft base + /in)',
        colPrimary: (u: string) => `Ideal Weight (${u})`,
        colSecondary: (u: string) => `Equivalent (${u})`,
        colDiff: 'Diff vs. Current',
        formulaNotes: {
          devine: 'Originally developed for drug dosage calculation; most widely cited.',
          robinson: 'Revised Devine coefficients using 1959 Metropolitan Life data.',
          miller: 'Derived from 1983 Metropolitan Life actuarial tables.',
          hamwi: 'Classic clinical nutrition quick-estimation rule (1964).',
        } as Record<IdealWeightFormulaId, string>,
        scopeTitle: 'Formula Scope & Important Reference Note',
        scopeText: `Devine (1974), Robinson (1983), Miller (1983), and Hamwi (1964) are derived for adult heights centered around 5 ft (${FIVE_FEET_CM} cm / ${FIVE_FEET_INCHES} in) to ~${APPLICABLE_HEIGHT_MAX_CM} cm (6'11"). Below ${FIVE_FEET_CM} cm, each formula decrements at the same per-inch rate for reference.`,
        statDisclaimer:
          'Ideal weight is only a statistical reference — muscle mass and body fat percentage are equally important.',
        relatedLabel: 'Related Health Calculators',
        bmiLinkLabel: 'BMI Calculator',
        bodyFatLinkLabel: 'Body Fat Calculator',
        categories: {
          underweight: 'Underweight',
          normal: 'Normal',
          overweight: 'Overweight',
          obese: 'Obese',
        } as Record<BmiCategory, string>,
        whoSubClasses: {
          none: '',
          obese_class_1: 'Class I',
          obese_class_2: 'Class II',
          obese_class_3: 'Class III',
        } as Record<BmiWhoSubClass, string>,
        errors: {
          invalid_unit: 'Invalid unit system.',
          invalid_gender: 'Please select Male or Female.',
          invalid_height: `Enter a valid height (${MIN_HEIGHT_CM}–${MAX_HEIGHT_CM} cm or ${MIN_HEIGHT_IN}–${MAX_HEIGHT_IN} in).`,
          invalid_weight: `Enter a valid weight (${MIN_WEIGHT_KG}–${MAX_WEIGHT_KG} kg or ${MIN_WEIGHT_LB}–${MAX_WEIGHT_LB} lb), or leave blank.`,
        } as Record<IdealWeightErrorCode, string>,
        reportTitle: 'Ideal Weight Report',
      }
    }

    if (language === 'ja-JP') {
      return {
        presetsLabel: 'クイックプリセット',
        presetNames: {
          male_175: '男性 · 175 cm / 72 kg',
          female_162: '女性 · 162 cm / 54 kg',
          short_148: '女性 · 148 cm (5ft未満)',
          imperial_male: '男性 · 70 in / 170 lb',
        } as Record<IdealWeightPreset['id'], string>,
        resetBtn: 'リセット',
        copyReport: 'レポートをコピー',
        inputTitle: '身体パラメータ',
        genderLabel: '性別',
        genderOptions: {
          male: '男性',
          female: '女性',
        } as Record<IdealWeightGender, string>,
        unitLabel: '単位系',
        metricBtn: 'メートル法 (cm / kg)',
        imperialBtn: 'ヤード・ポンド法 (in / lb)',
        heightLabel: '身長',
        weightLabel: '現在の体重（任意）',
        weightPlaceholder: '未入力なら身長のみで算出',
        clearWeightBtn: 'クリア',
        heightUnitMetric: 'cm',
        heightUnitImperial: 'in',
        weightUnitMetric: 'kg',
        weightUnitImperial: 'lb',
        baseOffsetLabel: (diffIn: number) =>
          diffIn >= 0
            ? `5フィート (${FIVE_FEET_CM} cm) より +${diffIn.toFixed(2)} in`
            : `5フィート (${FIVE_FEET_CM} cm) より ${diffIn.toFixed(2)} in`,
        healthyCardTitle: 'BMI 健康体重範囲 (WHO 18.5–24.9)',
        healthyMidLabel: '中央目安 (BMI 21.7)',
        medianCardTitle: '4公式 理想体重の中央値',
        formulaSpanLabel: '4公式の最小〜最大',
        formulaMeanLabel: '4公式の平均値',
        currentSectionTitle: '現在の体重との差・BMI 判定',
        deltaMedianLabel: '理想体重中央値との差',
        currentBmiLabel: '現在の BMI (WHO)',
        medianEqualText: '4公式の中央値と一致しています',
        medianAboveText: (kg: number, lb: number, pct: number, u: IdealWeightUnitSystem) =>
          `中央値より ${u === 'metric' ? `${kg} kg (${lb} lb)` : `${lb} lb (${kg} kg)`} 重め (+${pct}%)`,
        medianBelowText: (kg: number, lb: number, pct: number, u: IdealWeightUnitSystem) =>
          `中央値より ${u === 'metric' ? `${kg} kg (${lb} lb)` : `${lb} lb (${kg} kg)`} 軽め (${pct}%)`,
        bmiWithinText: 'BMI 18.5–24.9 の健康体重範囲内です',
        bmiBelowText: (kg: number, lb: number, u: IdealWeightUnitSystem) =>
          `BMI 18.5 の下限より ${u === 'metric' ? `${kg} kg` : `${lb} lb`} 不足`,
        bmiAboveText: (kg: number, lb: number, u: IdealWeightUnitSystem) =>
          `BMI 24.9 の上限より ${u === 'metric' ? `${kg} kg` : `${lb} lb`} 超過`,
        positionBarTitle: '現在体重と理想体重の位置バー',
        positionNoWeightHint:
          '左側で現在の体重（任意）を入力すると、BMI区分バー上に現在位置が表示されます。',
        positionCurrentTag: '現在',
        positionMedianTag: '中央値',
        belowBaseNotice: `入力身長は基準の5フィート（${FIVE_FEET_CM} cm / ${FIVE_FEET_INCHES} in）未満です。各公式の1インチあたりの増減率をそのまま減算した外挿参考値を表示しています。`,
        aboveRangeNotice: `身長が ${APPLICABLE_HEIGHT_MAX_CM} cm を超えています。高身長域では線形公式に誤差が出やすいため、BMIや体組成と併せてご参照ください。`,
        tableTitle: '4つの古典的理想体重公式の比較',
        tableSub: 'いずれも5フィート（60 in / 152.4 cm）を基準に1インチごとに加減します。',
        colFormula: '公式（発表年）',
        colRule: '計算式（5ft基準 + /in）',
        colPrimary: (u: string) => `理想体重 (${u})`,
        colSecondary: (u: string) => `換算値 (${u})`,
        colDiff: '現在体重との差',
        formulaNotes: {
          devine: '薬剤投与量算出のために考案され、最も広く引用される標準式。',
          robinson: '1959年メトロポリタン生命保険データに基づき Devine 式を改訂。',
          miller: '1983年メトロポリタン生命保険の統計表から導出された公式。',
          hamwi: '臨床栄養学で広く使われる簡易推定式（1964年）。',
        } as Record<IdealWeightFormulaId, string>,
        scopeTitle: '公式の適用範囲と参考上の注意',
        scopeText: `Devine（1974）、Robinson（1983）、Miller（1983）、Hamwi（1964）は、成人身長 5フィート（${FIVE_FEET_CM} cm / ${FIVE_FEET_INCHES} in）〜約 ${APPLICABLE_HEIGHT_MAX_CM} cm を主な対象としています。${FIVE_FEET_CM} cm 未満では同一の1インチ増減値で線形に減算します。`,
        statDisclaimer:
          '理想体重は統計的な目安に過ぎません。筋肉量や体脂肪率も同様に重要です。',
        relatedLabel: '関連する健康計算機',
        bmiLinkLabel: 'BMI 計算機',
        bodyFatLinkLabel: '体脂肪率計算機',
        categories: {
          underweight: '低体重',
          normal: '標準',
          overweight: '過体重',
          obese: '肥満',
        } as Record<BmiCategory, string>,
        whoSubClasses: {
          none: '',
          obese_class_1: '1度',
          obese_class_2: '2度',
          obese_class_3: '3度',
        } as Record<BmiWhoSubClass, string>,
        errors: {
          invalid_unit: '単位系の指定が不正です。',
          invalid_gender: '性別（男性/女性）を選択してください。',
          invalid_height: `有効な身長を入力してください（${MIN_HEIGHT_CM}–${MAX_HEIGHT_CM} cm または ${MIN_HEIGHT_IN}–${MAX_HEIGHT_IN} in）。`,
          invalid_weight: `有効な体重を入力するか空欄にしてください（${MIN_WEIGHT_KG}–${MAX_WEIGHT_KG} kg または ${MIN_WEIGHT_LB}–${MAX_WEIGHT_LB} lb）。`,
        } as Record<IdealWeightErrorCode, string>,
        reportTitle: '理想体重計算レポート',
      }
    }

    return {
      presetsLabel: '快捷预设',
      presetNames: {
        male_175: '男性 · 175 cm / 72 kg',
        female_162: '女性 · 162 cm / 54 kg',
        short_148: '女性 · 148 cm（低于5英尺）',
        imperial_male: '男性 · 70 in / 170 lb',
      } as Record<IdealWeightPreset['id'], string>,
      resetBtn: '重置',
      copyReport: '复制报告',
      inputTitle: '身体参数输入',
      genderLabel: '性别',
      genderOptions: {
        male: '男',
        female: '女',
      } as Record<IdealWeightGender, string>,
      unitLabel: '单位制',
      metricBtn: '公制 (cm / kg)',
      imperialBtn: '英制 (in / lb)',
      heightLabel: '身高',
      weightLabel: '当前体重（可选）',
      weightPlaceholder: '留空则仅按身高计算',
      clearWeightBtn: '清空',
      heightUnitMetric: 'cm',
      heightUnitImperial: 'in',
      weightUnitMetric: 'kg',
      weightUnitImperial: 'lb',
      baseOffsetLabel: (diffIn: number) =>
        diffIn >= 0
          ? `高于 5 英尺（${FIVE_FEET_CM} cm）+${diffIn.toFixed(2)} in`
          : `低于 5 英尺（${FIVE_FEET_CM} cm）${diffIn.toFixed(2)} in`,
      healthyCardTitle: 'BMI 健康体重区间（WHO 18.5–24.9）',
      healthyMidLabel: '区间中位（BMI 21.7）',
      medianCardTitle: '四公式理想体重中位数',
      formulaSpanLabel: '四公式区间',
      formulaMeanLabel: '四公式均值',
      currentSectionTitle: '当前体重差值与 BMI 分级',
      deltaMedianLabel: '距理想体重中位数差值',
      currentBmiLabel: '当前 BMI（WHO 分级）',
      medianEqualText: '恰好等于四公式理想体重中位数',
      medianAboveText: (kg: number, lb: number, pct: number, u: IdealWeightUnitSystem) =>
        `高于中位数 ${u === 'metric' ? `${kg} kg (${lb} lb)` : `${lb} lb (${kg} kg)`}（+${pct}%）`,
      medianBelowText: (kg: number, lb: number, pct: number, u: IdealWeightUnitSystem) =>
        `低于中位数 ${u === 'metric' ? `${kg} kg (${lb} lb)` : `${lb} lb (${kg} kg)`}（${pct}%）`,
      bmiWithinText: '处于 BMI 18.5–24.9 健康体重范围内',
      bmiBelowText: (kg: number, lb: number, u: IdealWeightUnitSystem) =>
        `低于 BMI 18.5 下限 ${u === 'metric' ? `${kg} kg` : `${lb} lb`}`,
      bmiAboveText: (kg: number, lb: number, u: IdealWeightUnitSystem) =>
        `高于 BMI 24.9 上限 ${u === 'metric' ? `${kg} kg` : `${lb} lb`}`,
      positionBarTitle: '当前体重定位条',
      positionNoWeightHint:
        '在左侧填入可选「当前体重」，即可在 BMI 健康区间与公式中位数标尺上查看当前所处位置。',
      positionCurrentTag: '当前',
      positionMedianTag: '中位数',
      belowBaseNotice: `当前身高低于 5 英尺（${FIVE_FEET_CM} cm / ${FIVE_FEET_INCHES} in）公式基准线：已按各公式每英寸相同增量等比递减推算，结果仅供线性参考。`,
      aboveRangeNotice: `当前身高高于 ${APPLICABLE_HEIGHT_MAX_CM} cm：经典线性公式在超高人群中可能存在偏差，建议结合 BMI 与体脂率综合评估。`,
      tableTitle: '四项经典理想体重公式对比',
      tableSub: '均以 5 英尺（60 in / 152.4 cm）为基准，按每英寸固定增量增减。',
      colFormula: '公式（年份）',
      colRule: '计算规则（5英尺基准 + 每英寸）',
      colPrimary: (u: string) => `理想体重 (${u})`,
      colSecondary: (u: string) => `换算 (${u})`,
      colDiff: '与当前体重差值',
      formulaNotes: {
        devine: '最早用于临床药物剂量推算，目前医学与健身领域引用最广。',
        robinson: '基于 1959 年大都会人寿保险数据对 Devine 公式进行修正。',
        miller: '基于 1983 年大都会人寿身高体重精算表拟合得出。',
        hamwi: '临床营养学经典的快速床旁估算公式（1964 年提出）。',
      } as Record<IdealWeightFormulaId, string>,
      scopeTitle: '公式适用范围与参考说明',
      scopeText: `Devine（1974）、Robinson（1983）、Miller（1983）、Hamwi（1964）四项公式主要适用于成年人身高 ${FIVE_FEET_CM} cm（5 英尺 / 60 英寸）至约 ${APPLICABLE_HEIGHT_MAX_CM} cm 范围；低于 ${FIVE_FEET_CM} cm 时按同一每英寸增量递减作为外推参考。`,
      statDisclaimer: '理想体重只是统计参考，肌肉量与体脂率同样重要。',
      relatedLabel: '相关健康计算器',
      bmiLinkLabel: 'BMI 身体质量指数计算器',
      bodyFatLinkLabel: '体脂率计算器',
      categories: {
        underweight: '偏瘦',
        normal: '正常',
        overweight: '超重',
        obese: '肥胖',
      } as Record<BmiCategory, string>,
      whoSubClasses: {
        none: '',
        obese_class_1: 'I 级',
        obese_class_2: 'II 级',
        obese_class_3: 'III 级',
      } as Record<BmiWhoSubClass, string>,
      errors: {
        invalid_unit: '单位制参数无效。',
        invalid_gender: '请选择性别（男 / 女）。',
        invalid_height: `请输入有效的身高（公制 ${MIN_HEIGHT_CM}–${MAX_HEIGHT_CM} cm 或英制 ${MIN_HEIGHT_IN}–${MAX_HEIGHT_IN} in）。`,
        invalid_weight: `请输入有效的当前体重（公制 ${MIN_WEIGHT_KG}–${MAX_WEIGHT_KG} kg 或英制 ${MIN_WEIGHT_LB}–${MAX_WEIGHT_LB} lb），或留空。`,
      } as Record<IdealWeightErrorCode, string>,
      reportTitle: '理想体重计算报告',
    }
  }, [language])

  const handleUnitSwitch = (nextUnit: IdealWeightUnitSystem) => {
    if (nextUnit === unit) return
    const h = Number(heightInput.trim())
    if (heightInput.trim() !== '' && Number.isFinite(h) && h > 0) {
      setHeightInput(String(convertHeightValue(h, unit, nextUnit)))
    }
    const w = Number(currentWeightInput.trim())
    if (currentWeightInput.trim() !== '' && Number.isFinite(w) && w > 0) {
      setCurrentWeightInput(String(convertWeightValue(w, unit, nextUnit)))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: IdealWeightPreset) => {
    setUnit(preset.unit)
    setGender(preset.gender)
    setHeightInput(preset.height)
    setCurrentWeightInput(preset.currentWeight)
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
  }

  const data = 'data' in result ? result.data : null
  const error = 'error' in result ? result.error : null

  const heightMin = unit === 'metric' ? MIN_HEIGHT_CM : MIN_HEIGHT_IN
  const heightMax = unit === 'metric' ? MAX_HEIGHT_CM : MAX_HEIGHT_IN
  const heightStep = unit === 'metric' ? 0.5 : 0.5
  const weightMin = unit === 'metric' ? MIN_WEIGHT_KG : MIN_WEIGHT_LB
  const weightMax = unit === 'metric' ? MAX_WEIGHT_KG : MAX_WEIGHT_LB
  const weightStep = 0.5

  const heightUnitLabel = unit === 'metric' ? ui.heightUnitMetric : ui.heightUnitImperial
  const weightUnitLabel = unit === 'metric' ? ui.weightUnitMetric : ui.weightUnitImperial
  const primaryUnitLabel = unit === 'metric' ? 'kg' : 'lb'
  const secondaryUnitLabel = unit === 'metric' ? 'lb' : 'kg'

  const sliderHeightVal = useMemo(() => {
    const n = Number(heightInput)
    return Number.isFinite(n)
      ? clamp(n, heightMin, heightMax)
      : unit === 'metric'
        ? 170
        : 67
  }, [heightInput, heightMin, heightMax, unit])

  const sliderWeightVal = useMemo(() => {
    const n = Number(currentWeightInput)
    if (currentWeightInput.trim() !== '' && Number.isFinite(n)) {
      return clamp(n, weightMin, weightMax)
    }
    if (data) {
      return unit === 'metric' ? data.medianKg : data.medianLb
    }
    return unit === 'metric' ? 65 : 143
  }, [currentWeightInput, weightMin, weightMax, data, unit])

  const copyReportText = useMemo(() => {
    if (!data) return ''
    const lines = [
      `${ui.reportTitle}`,
      `${ui.genderLabel}: ${ui.genderOptions[data.gender]}`,
      `${ui.heightLabel}: ${data.heightCm} cm (${data.heightIn} in / ${formatFeetInches(data.heightIn)})`,
      `${ui.healthyCardTitle}: ${data.bmiHealthyRange.minKg}–${data.bmiHealthyRange.maxKg} kg (${data.bmiHealthyRange.minLb}–${data.bmiHealthyRange.maxLb} lb)`,
      `${ui.medianCardTitle}: ${data.medianKg} kg (${data.medianLb} lb)`,
      ...data.formulas.map(
        f => `- ${f.name} (${f.year}): ${f.kg} kg / ${f.lb} lb`
      ),
    ]
    if (data.current) {
      const catLabel = ui.categories[data.current.bmiClassification.category]
      const sub =
        data.current.bmiClassification.whoSubClass !== 'none'
          ? ` (${ui.whoSubClasses[data.current.bmiClassification.whoSubClass]})`
          : ''
      lines.push(
        `${ui.weightLabel}: ${data.current.weightKg} kg (${data.current.weightLb} lb)`,
        `${ui.currentBmiLabel}: ${data.current.bmi.toFixed(1)} — ${catLabel}${sub}`,
        `${ui.deltaMedianLabel}: ${formatSigned(data.current.deltaFromMedianKg, 'kg')} (${formatSigned(data.current.deltaFromMedianLb, 'lb')})`
      )
    }
    lines.push(ui.statDisclaimer)
    return lines.join('\n')
  }, [data, ui])

  const barSegments = useMemo(() => {
    return [
      { from: BAR_MIN_BMI, to: IDEAL_BMI_MIN, color: '#0ea5e9', label: ui.categories.underweight },
      { from: IDEAL_BMI_MIN, to: 25.0, color: '#10b981', label: ui.categories.normal },
      { from: 25.0, to: 30.0, color: '#f59e0b', label: ui.categories.overweight },
      { from: 30.0, to: BAR_MAX_BMI, color: '#f43f5e', label: ui.categories.obese },
    ]
  }, [ui])

  const medianBmiEquivalent = data
    ? data.medianRawKg / (data.heightM * data.heightM)
    : 21.7
  const medianMarkerPct = bmiToBarPercent(medianBmiEquivalent)
  const currentMarkerPct =
    data?.current ? bmiToBarPercent(data.current.rawBmi) : null

  const activeCategoryStyle = data?.current
    ? CATEGORY_STYLE[data.current.bmiClassification.category]
    : CATEGORY_STYLE.normal

  const bmiThresholdWeights = useMemo(() => {
    if (!data) return null
    const h2 = data.heightM * data.heightM
    const toDisp = (bmiVal: number) => {
      const kg = bmiVal * h2
      return unit === 'metric'
        ? `${kg.toFixed(1)} kg`
        : `${(kg * 2.20462262185).toFixed(1)} lb`
    }
    return {
      b185: toDisp(18.5),
      b249: toDisp(24.9),
      b300: toDisp(30.0),
    }
  }, [data, unit])

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {ui.presetsLabel}:
            </span>
            {PRESETS.map(preset => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className="px-2.5 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 hover:border-brand-400 dark:hover:border-brand-500 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
              >
                {ui.presetNames[preset.id]}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="btn-secondary btn-sm"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{ui.resetBtn}</span>
            </button>
            <CopyButton
              text={copyReportText}
              label={ui.copyReport}
              className="border border-gray-200 dark:border-gray-700"
            />
          </div>
        </div>

        {/* Main Two-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column: Inputs */}
          <div className="lg:col-span-5 card p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2">
              <Ruler className="w-4 h-4 text-brand-500" />
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {ui.inputTitle}
              </h2>
            </div>

            {/* Gender Selection */}
            <div>
              <span className="label text-xs inline-flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-gray-400" />
                {ui.genderLabel}
              </span>
              <div className="grid grid-cols-2 gap-2">
                {(['male', 'female'] as const).map(opt => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setGender(opt)}
                    aria-pressed={gender === opt}
                    className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-medium border transition-colors ${
                      gender === opt
                        ? 'bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 border-gray-900 dark:border-gray-100 shadow-sm'
                        : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                  >
                    {ui.genderOptions[opt]}
                  </button>
                ))}
              </div>
            </div>

            {/* Unit System Toggle */}
            <div>
              <span className="label text-xs">{ui.unitLabel}</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleUnitSwitch('metric')}
                  aria-pressed={unit === 'metric'}
                  className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-medium border transition-colors ${
                    unit === 'metric'
                      ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                      : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                  }`}
                >
                  {ui.metricBtn}
                </button>
                <button
                  type="button"
                  onClick={() => handleUnitSwitch('imperial')}
                  aria-pressed={unit === 'imperial'}
                  className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-medium border transition-colors ${
                    unit === 'imperial'
                      ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                      : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                  }`}
                >
                  {ui.imperialBtn}
                </button>
              </div>
            </div>

            {/* Height: Number + Slider */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="iw-height" className="label text-xs mb-0">
                  {ui.heightLabel} ({heightUnitLabel})
                </label>
                <span className="text-[11px] text-gray-400 dark:text-gray-500 font-mono">
                  {heightMin}–{heightMax} {heightUnitLabel}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <input
                  id="iw-height"
                  type="number"
                  min={heightMin}
                  max={heightMax}
                  step={heightStep}
                  value={heightInput}
                  onChange={e => setHeightInput(e.target.value)}
                  className={`input-field font-mono w-28 flex-shrink-0 ${
                    error === 'invalid_height'
                      ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                      : ''
                  }`}
                />
                <input
                  type="range"
                  aria-label={`${ui.heightLabel} slider`}
                  min={heightMin}
                  max={heightMax}
                  step={heightStep}
                  value={sliderHeightVal}
                  onChange={e => setHeightInput(e.target.value)}
                  className="w-full accent-brand-600 cursor-pointer"
                />
              </div>
              {data && (
                <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-gray-500 dark:text-gray-400 font-mono">
                  <span>
                    {unit === 'metric'
                      ? `≈ ${data.heightIn} in (${formatFeetInches(data.heightIn)})`
                      : `≈ ${data.heightCm} cm (${formatFeetInches(data.heightIn)})`}
                  </span>
                  <span>{ui.baseOffsetLabel(data.inchesOver5Ft)}</span>
                </div>
              )}
            </div>

            {/* Optional Current Weight: Number + Slider */}
            <div className="space-y-2 pt-3 border-t border-gray-100 dark:border-gray-800">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="iw-weight" className="label text-xs mb-0">
                  {ui.weightLabel} ({weightUnitLabel})
                </label>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-gray-400 dark:text-gray-500 font-mono">
                    {weightMin}–{weightMax} {weightUnitLabel}
                  </span>
                  {currentWeightInput.trim() !== '' && (
                    <button
                      type="button"
                      onClick={() => setCurrentWeightInput('')}
                      className="inline-flex items-center gap-0.5 text-[11px] text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800"
                    >
                      <X className="w-3 h-3" />
                      {ui.clearWeightBtn}
                    </button>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <input
                  id="iw-weight"
                  type="number"
                  min={weightMin}
                  max={weightMax}
                  step={weightStep}
                  placeholder={ui.weightPlaceholder}
                  value={currentWeightInput}
                  onChange={e => setCurrentWeightInput(e.target.value)}
                  className={`input-field font-mono w-28 flex-shrink-0 ${
                    error === 'invalid_weight'
                      ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                      : ''
                  }`}
                />
                <input
                  type="range"
                  aria-label={`${ui.weightLabel} slider`}
                  min={weightMin}
                  max={weightMax}
                  step={weightStep}
                  value={sliderWeightVal}
                  onChange={e => setCurrentWeightInput(e.target.value)}
                  className="w-full accent-brand-600 cursor-pointer"
                />
              </div>
              {data?.current ? (
                <p className="text-[11px] text-gray-500 dark:text-gray-400 font-mono">
                  {unit === 'metric'
                    ? `≈ ${data.current.weightLb} lb`
                    : `≈ ${data.current.weightKg} kg`}
                </p>
              ) : (
                <p className="text-[11px] text-gray-400 dark:text-gray-500">
                  {ui.weightPlaceholder}
                </p>
              )}
            </div>

            {/* Validation Error */}
            {error && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 flex items-start gap-2 text-xs text-red-700 dark:text-red-300"
              >
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{ui.errors[error]}</span>
              </div>
            )}
          </div>

          {/* Right Column: Large BMI Healthy Range + Formula Median + Current Position Bar */}
          <div className="lg:col-span-7 card p-5 sm:p-6 space-y-5">
            {data ? (
              <>
                {/* Large Summary Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Large BMI Healthy Weight Range */}
                  <div className="p-4 sm:p-5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      <Target className="w-4 h-4" />
                      <span>{ui.healthyCardTitle}</span>
                    </div>
                    <div className="text-3xl sm:text-4xl font-black font-mono tracking-tight text-emerald-800 dark:text-emerald-200">
                      {unit === 'metric'
                        ? `${data.bmiHealthyRange.minKg} – ${data.bmiHealthyRange.maxKg}`
                        : `${data.bmiHealthyRange.minLb} – ${data.bmiHealthyRange.maxLb}`}
                      <span className="text-base font-bold ml-1.5">{primaryUnitLabel}</span>
                    </div>
                    <div className="text-xs font-mono text-emerald-700/85 dark:text-emerald-300/85">
                      {unit === 'metric'
                        ? `≈ ${data.bmiHealthyRange.minLb} – ${data.bmiHealthyRange.maxLb} lb`
                        : `≈ ${data.bmiHealthyRange.minKg} – ${data.bmiHealthyRange.maxKg} kg`}
                    </div>
                    <div className="pt-1 border-t border-emerald-200/70 dark:border-emerald-800/70 text-[11px] font-mono text-emerald-700 dark:text-emerald-300">
                      {ui.healthyMidLabel}:{' '}
                      {unit === 'metric'
                        ? `${data.bmiHealthyRange.midKg} kg (${data.bmiHealthyRange.midLb} lb)`
                        : `${data.bmiHealthyRange.midLb} lb (${data.bmiHealthyRange.midKg} kg)`}
                    </div>
                  </div>

                  {/* 4-Formula Median Card */}
                  <div className="p-4 sm:p-5 rounded-xl bg-brand-50/70 dark:bg-brand-950/30 border border-brand-200 dark:border-brand-800 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-brand-700 dark:text-brand-300">
                      <Scale className="w-4 h-4" />
                      <span>{ui.medianCardTitle}</span>
                    </div>
                    <div className="text-3xl sm:text-4xl font-black font-mono tracking-tight text-brand-800 dark:text-brand-200">
                      {unit === 'metric' ? data.medianKg : data.medianLb}
                      <span className="text-base font-bold ml-1.5">{primaryUnitLabel}</span>
                    </div>
                    <div className="text-xs font-mono text-brand-700/85 dark:text-brand-300/85">
                      {unit === 'metric' ? `≈ ${data.medianLb} lb` : `≈ ${data.medianKg} kg`}
                    </div>
                    <div className="pt-1 border-t border-brand-200/70 dark:border-brand-800/70 text-[11px] font-mono text-brand-700 dark:text-brand-300 space-y-0.5">
                      <div>
                        {ui.formulaSpanLabel}:{' '}
                        {unit === 'metric'
                          ? `${data.formulaMinKg} – ${data.formulaMaxKg} kg`
                          : `${data.formulaMinLb} – ${data.formulaMaxLb} lb`}
                      </div>
                      <div>
                        {ui.formulaMeanLabel}:{' '}
                        {unit === 'metric' ? `${data.meanKg} kg` : `${data.meanLb} lb`}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Current Weight Analysis (if entered) */}
                {data.current && (
                  <div
                    className={`p-4 rounded-xl border space-y-2.5 ${activeCategoryStyle.bg} ${activeCategoryStyle.border}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-800 dark:text-gray-200">
                        <Activity className="w-4 h-4 text-brand-500" />
                        <span>{ui.currentSectionTitle}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono text-gray-600 dark:text-gray-300">
                          {ui.currentBmiLabel}:{' '}
                          <strong className={activeCategoryStyle.text}>
                            {data.current.bmi.toFixed(1)}
                          </strong>
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-white/80 dark:bg-gray-900/70 ${activeCategoryStyle.text} ${activeCategoryStyle.border}`}
                        >
                          {ui.categories[data.current.bmiClassification.category]}
                          {data.current.bmiClassification.whoSubClass !== 'none'
                            ? ` · ${ui.whoSubClasses[data.current.bmiClassification.whoSubClass]}`
                            : ''}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      <div className="p-2.5 rounded-lg bg-white/75 dark:bg-gray-900/50 border border-black/5 dark:border-white/10">
                        <div className="text-gray-500 dark:text-gray-400">
                          {ui.deltaMedianLabel}
                        </div>
                        <div className="font-semibold font-mono text-gray-900 dark:text-gray-100 mt-0.5">
                          {data.current.medianRelation === 'equal'
                            ? ui.medianEqualText
                            : data.current.medianRelation === 'above'
                              ? ui.medianAboveText(
                                  data.current.absDeltaFromMedianKg,
                                  data.current.absDeltaFromMedianLb,
                                  data.current.deltaFromMedianPercent,
                                  unit
                                )
                              : ui.medianBelowText(
                                  data.current.absDeltaFromMedianKg,
                                  data.current.absDeltaFromMedianLb,
                                  data.current.deltaFromMedianPercent,
                                  unit
                                )}
                        </div>
                      </div>

                      <div className="p-2.5 rounded-lg bg-white/75 dark:bg-gray-900/50 border border-black/5 dark:border-white/10 flex items-start gap-2">
                        {data.current.bmiRangeStatus === 'within' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
                        ) : (
                          <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                        )}
                        <div className="font-medium text-gray-800 dark:text-gray-200">
                          {data.current.bmiRangeStatus === 'within'
                            ? ui.bmiWithinText
                            : data.current.bmiRangeStatus === 'below'
                              ? ui.bmiBelowText(
                                  data.current.deltaToHealthyKg,
                                  data.current.deltaToHealthyLb,
                                  unit
                                )
                              : ui.bmiAboveText(
                                  data.current.deltaToHealthyKg,
                                  data.current.deltaToHealthyLb,
                                  unit
                                )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Current Weight & Formula Position Bar */}
                <div className="space-y-2.5 pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                      {ui.positionBarTitle}
                    </h3>
                    {bmiThresholdWeights && (
                      <span className="text-[11px] font-mono text-gray-400 dark:text-gray-500">
                        18.5={bmiThresholdWeights.b185} · 24.9={bmiThresholdWeights.b249} · 30={bmiThresholdWeights.b300}
                      </span>
                    )}
                  </div>

                  <div className="relative pt-7 pb-6">
                    {/* Median Marker Pin */}
                    <div
                      className="absolute bottom-0 -translate-x-1/2 flex flex-col items-center z-10"
                      style={{ left: `${medianMarkerPct}%` }}
                    >
                      <span className="w-0.5 h-3.5 bg-brand-600 dark:bg-brand-400" />
                      <span className="px-1.5 py-0.5 rounded bg-brand-600 dark:bg-brand-500 text-white text-[10px] font-mono font-semibold whitespace-nowrap">
                        {ui.positionMedianTag} {unit === 'metric' ? `${data.medianKg}kg` : `${data.medianLb}lb`}
                      </span>
                    </div>

                    {/* Current Weight Floating Marker */}
                    {currentMarkerPct !== null && data.current && (
                      <div
                        className="absolute top-0 -translate-x-1/2 flex flex-col items-center transition-all duration-200 z-20"
                        style={{ left: `${currentMarkerPct}%` }}
                      >
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold text-white shadow-sm whitespace-nowrap ${activeCategoryStyle.bar}`}
                        >
                          {ui.positionCurrentTag}{' '}
                          {unit === 'metric'
                            ? `${data.current.weightKg}kg`
                            : `${data.current.weightLb}lb`}
                        </span>
                        <span
                          className="w-0 h-0 border-l-[4px] border-r-[4px] border-t-[5px] border-l-transparent border-r-transparent"
                          style={{ borderTopColor: activeCategoryStyle.hex }}
                        />
                      </div>
                    )}

                    {/* Multi-segment BMI spectrum bar */}
                    <div className="h-4 w-full rounded-full overflow-hidden flex bg-gray-100 dark:bg-gray-800 relative">
                      {barSegments.map(seg => {
                        const widthPct =
                          ((seg.to - seg.from) / (BAR_MAX_BMI - BAR_MIN_BMI)) * 100
                        return (
                          <div
                            key={seg.label}
                            style={{ width: `${widthPct}%`, backgroundColor: seg.color }}
                            title={`${seg.label}: BMI ${seg.from}–${seg.to}`}
                          />
                        )
                      })}
                    </div>
                  </div>

                  {/* Bar Legend */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                    {barSegments.map((seg, idx) => {
                      const rangeText =
                        idx === 0
                          ? `< ${seg.to}`
                          : idx === barSegments.length - 1
                            ? `≥ ${seg.from}`
                            : `${seg.from}–${idx === 1 ? '24.9' : '29.9'}`
                      return (
                        <div
                          key={seg.label}
                          className="flex items-center gap-1.5 text-gray-600 dark:text-gray-400"
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-sm flex-shrink-0"
                            style={{ backgroundColor: seg.color }}
                          />
                          <span className="truncate font-medium">{seg.label}</span>
                          <span className="font-mono text-gray-400 dark:text-gray-500">
                            {rangeText}
                          </span>
                        </div>
                      )
                    })}
                  </div>

                  {!data.current && (
                    <p className="text-xs text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800/60 px-3 py-2 rounded-lg">
                      {ui.positionNoWeightHint}
                    </p>
                  )}
                </div>

                {/* Below 5 ft or Above Typical Range Notices */}
                {(data.isBelowBaseHeight || data.isAboveTypicalRange) && (
                  <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300">
                    <Info className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                    <span>
                      {data.isBelowBaseHeight ? ui.belowBaseNotice : ui.aboveRangeNotice}
                    </span>
                  </div>
                )}
              </>
            ) : (
              <div className="py-12 text-center text-sm text-gray-500 dark:text-gray-400">
                {error ? ui.errors[error] : ''}
              </div>
            )}
          </div>
        </div>

        {/* 4-Formula Comparison Table */}
        {data && (
          <section className="card p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {ui.tableTitle}
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {ui.tableSub}
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                    <th className="py-2.5 pr-3 font-medium">{ui.colFormula}</th>
                    <th className="py-2.5 px-3 font-medium">{ui.colRule}</th>
                    <th className="py-2.5 px-3 font-medium text-right">
                      {ui.colPrimary(primaryUnitLabel)}
                    </th>
                    <th className="py-2.5 px-3 font-medium text-right">
                      {ui.colSecondary(secondaryUnitLabel)}
                    </th>
                    {data.current && (
                      <th className="py-2.5 pl-3 font-medium text-right">{ui.colDiff}</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                  {data.formulas.map(f => {
                    const primaryVal = unit === 'metric' ? f.kg : f.lb
                    const secondaryVal = unit === 'metric' ? f.lb : f.kg
                    const diffVal =
                      unit === 'metric' ? f.diffFromCurrentKg : f.diffFromCurrentLb
                    return (
                      <tr
                        key={f.id}
                        className="hover:bg-gray-50/70 dark:hover:bg-gray-800/40 transition-colors"
                      >
                        <td className="py-3 pr-3">
                          <div className="font-semibold text-gray-900 dark:text-gray-100 whitespace-nowrap">
                            {f.name}{' '}
                            <span className="text-xs font-mono font-normal text-gray-500 dark:text-gray-400">
                              ({f.year})
                            </span>
                          </div>
                          <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                            {ui.formulaNotes[f.id]}
                          </div>
                        </td>
                        <td className="py-3 px-3 font-mono text-xs text-gray-600 dark:text-gray-400 whitespace-nowrap">
                          {f.baseKg.toFixed(1)} kg + {f.perInchKg} × (in − 60)
                        </td>
                        <td className="py-3 px-3 font-mono font-bold text-right text-brand-600 dark:text-brand-400 whitespace-nowrap">
                          {primaryVal.toFixed(1)} {primaryUnitLabel}
                        </td>
                        <td className="py-3 px-3 font-mono text-xs text-right text-gray-600 dark:text-gray-400 whitespace-nowrap">
                          {secondaryVal.toFixed(1)} {secondaryUnitLabel}
                        </td>
                        {data.current && diffVal !== null && (
                          <td
                            className={`py-3 pl-3 font-mono text-xs font-semibold text-right whitespace-nowrap ${
                              diffVal > 0
                                ? 'text-amber-600 dark:text-amber-400'
                                : diffVal < 0
                                  ? 'text-sky-600 dark:text-sky-400'
                                  : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {formatSigned(diffVal, primaryUnitLabel)}
                          </td>
                        )}
                      </tr>
                    )
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-gray-200 dark:border-gray-700 bg-gray-50/70 dark:bg-gray-900/50 font-semibold">
                    <td className="py-2.5 pr-3 text-gray-900 dark:text-gray-100">
                      {ui.medianCardTitle}
                    </td>
                    <td className="py-2.5 px-3 text-xs font-normal text-gray-500 dark:text-gray-400">
                      {ui.formulaMeanLabel}:{' '}
                      <span className="font-mono">
                        {unit === 'metric' ? `${data.meanKg} kg` : `${data.meanLb} lb`}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-right text-brand-600 dark:text-brand-400 whitespace-nowrap">
                      {unit === 'metric' ? `${data.medianKg} kg` : `${data.medianLb} lb`}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-xs text-right text-gray-600 dark:text-gray-400 whitespace-nowrap">
                      {unit === 'metric' ? `${data.medianLb} lb` : `${data.medianKg} kg`}
                    </td>
                    {data.current && (
                      <td className="py-2.5 pl-3 font-mono text-xs text-right text-gray-800 dark:text-gray-200 whitespace-nowrap">
                        {formatSigned(
                          unit === 'metric'
                            ? data.current.deltaFromMedianKg
                            : data.current.deltaFromMedianLb,
                          primaryUnitLabel
                        )}
                      </td>
                    )}
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>
        )}

        {/* Scope, Statistical Disclaimer & Related Tools */}
        <section className="card p-5 sm:p-6 space-y-4">
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-brand-500 flex-shrink-0 mt-0.5" />
            <div className="space-y-1.5 text-xs leading-relaxed text-gray-600 dark:text-gray-400">
              <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                {ui.scopeTitle}
              </div>
              <p>{ui.scopeText}</p>
              <p className="font-medium text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 rounded-lg px-3 py-2">
                {ui.statDisclaimer}
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-gray-100 dark:border-gray-800 flex flex-wrap items-center gap-3 text-xs">
            <span className="text-gray-500 dark:text-gray-400 font-medium">
              {ui.relatedLabel}:
            </span>
            <Link
              to="/misc/bmi-calculator"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gray-100 dark:bg-gray-800 text-brand-600 dark:text-brand-400 hover:bg-brand-50 dark:hover:bg-brand-950/40 font-medium transition-colors"
            >
              <span>{ui.bmiLinkLabel}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              to="/misc/body-fat-calculator"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gray-100 dark:bg-gray-800 text-brand-600 dark:text-brand-400 hover:bg-brand-50 dark:hover:bg-brand-950/40 font-medium transition-colors"
            >
              <span>{ui.bodyFatLinkLabel}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>
      </div>
    </ToolPage>
  )
}
