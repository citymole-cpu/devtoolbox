import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  ADULT_AVERAGE_BSA_M2,
  ADULT_FEMALE_REFERENCE_BSA_M2,
  ADULT_MALE_REFERENCE_BSA_M2,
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
  parseAndCalculateBsa,
  type BsaAdultComparisonLevel,
  type BsaErrorCode,
  type BsaFormulaId,
  type BsaUnitSystem,
} from '../../lib/bodySurfaceAreaCalculator'
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Calculator,
  Info,
  RotateCcw,
  Ruler,
  Scale,
} from 'lucide-react'

interface BsaPreset {
  id: 'adult_avg' | 'adult_male' | 'adult_female' | 'child' | 'infant' | 'imperial_sample'
  unit: BsaUnitSystem
  height: number
  weight: number
}

const BSA_PRESETS: readonly BsaPreset[] = [
  { id: 'adult_avg', unit: 'metric', height: 170, weight: 63 },
  { id: 'adult_male', unit: 'metric', height: 175, weight: 72 },
  { id: 'adult_female', unit: 'metric', height: 162, weight: 55 },
  { id: 'child', unit: 'metric', height: 120, weight: 24 },
  { id: 'infant', unit: 'metric', height: 68, weight: 8 },
  { id: 'imperial_sample', unit: 'imperial', height: 69, weight: 154 },
] as const

const DEFAULT_PRESET = BSA_PRESETS[0]

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val))
}

function formatFeetInches(inches: number): string {
  const totalRounded = Math.round(inches * 10) / 10
  const feet = Math.floor(totalRounded / 12)
  const remInches = (totalRounded - feet * 12).toFixed(1)
  return `${feet}'${remInches}"`
}

function formatSigned(val: number, decimals = 2): string {
  const fixed = Math.abs(val).toFixed(decimals)
  if (val > 0) return `+${fixed}`
  if (val < 0) return `-${fixed}`
  return `0.${'0'.repeat(decimals)}`
}

export default function BodySurfaceAreaCalculator() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<BsaUnitSystem>(DEFAULT_PRESET.unit)
  const [heightInput, setHeightInput] = useState<string>(String(DEFAULT_PRESET.height))
  const [weightInput, setWeightInput] = useState<string>(String(DEFAULT_PRESET.weight))

  const result = useMemo(
    () =>
      parseAndCalculateBsa({
        unit,
        height: heightInput,
        weight: weightInput,
      }),
    [unit, heightInput, weightInput]
  )

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        presetsLabel: 'Presets',
        presetNames: {
          adult_avg: 'Reference Adult (170cm / 63kg)',
          adult_male: 'Adult Male (175cm / 72kg)',
          adult_female: 'Adult Female (162cm / 55kg)',
          child: 'Child (120cm / 24kg)',
          infant: 'Infant (68cm / 8kg)',
          imperial_sample: 'Imperial (69in / 154lb)',
        },
        resetBtn: 'Reset',
        copySummary: 'Copy Report',
        inputTitle: 'Body Measurements',
        unitLabel: 'Unit System',
        metricBtn: 'Metric (cm / kg)',
        imperialBtn: 'Imperial (in / lb)',
        heightLabel: 'Height',
        weightLabel: 'Weight',
        heightUnitMetric: 'cm',
        heightUnitImperial: 'in',
        weightUnitMetric: 'kg',
        weightUnitImperial: 'lb',
        rangeHint: (min: number, max: number, u: string) => `Valid range: ${min}–${max} ${u}`,
        convertedReadout: 'Converted',
        summaryTitle: 'Body Surface Area (BSA) Overview',
        meanLabel: '3-Formula Mean BSA',
        rangeLabel: 'Formula Range',
        spreadLabel: 'Max Spread',
        bmiLabel: 'Reference BMI',
        adultRefTitle: `Comparison vs Adult Average (~${ADULT_AVERAGE_BSA_M2} m²)`,
        adultRefSub: `Typical adult reference: ~${ADULT_AVERAGE_BSA_M2} m² (female ~${ADULT_FEMALE_REFERENCE_BSA_M2} m², male ~${ADULT_MALE_REFERENCE_BSA_M2} m²)`,
        adultLevelLabels: {
          below: 'Below 1.7 m² Adult Average',
          near: 'Near 1.7 m² Adult Average (±5%)',
          above: 'Above 1.7 m² Adult Average',
        } as Record<BsaAdultComparisonLevel, string>,
        diffLabel: 'Difference',
        ratioLabel: 'vs 1.7 m²',
        scaleMinLabel: '0.3 m² (Infant)',
        scaleRefLabel: '1.7 m² Adult Avg',
        scaleMaxLabel: '2.8 m²',
        formulasTitle: 'Three-Formula BSA Comparison & Applicable Scenarios',
        formulasSub: 'Side-by-side comparison of Mosteller, Du Bois, and Haycock equations',
        colFormula: 'Formula',
        colResult: 'BSA (m²)',
        colPrecise: '3-Decimal',
        colVsMean: 'vs Mean',
        colVsAdult: 'vs 1.7 m²',
        colScenario: 'Applicable Scenarios',
        equationLabel: 'Equation',
        substitutedLabel: 'Calculation',
        formulaMeta: {
          mosteller: {
            title: 'Mosteller (1987)',
            badge: 'Clinical Routine',
            equation: '√(Height(cm) × Weight(kg) / 3600)',
            scenario:
              'Most widely adopted in clinical practice and oncology chemotherapy dosing due to its simplicity and good agreement across adults and children.',
          },
          dubois: {
            title: 'Du Bois & Du Bois (1916)',
            badge: 'Classic Adult Standard',
            equation: '0.007184 × Weight(kg)^0.425 × Height(cm)^0.725',
            scenario:
              'Classic physiological reference used in cardiac index (CI), GFR normalization, and adult studies; may slightly underestimate in infants or very small/obese habitus.',
          },
          haycock: {
            title: 'Haycock (1978)',
            badge: 'Pediatrics & Wide Range',
            equation: '0.024265 × Weight(kg)^0.5378 × Height(cm)^0.3964',
            scenario:
              'Validated geometrically across newborns, infants, children, and adults; preferred in pediatrics and across extreme weight-to-height proportions.',
          },
        } as Record<
          BsaFormulaId,
          { title: string; badge: string; equation: string; scenario: string }
        >,
        disclaimerTitle: 'Important Medical & Clinical Notice',
        disclaimerText:
          'For educational and health reference only. Different formulas yield slightly different estimates and do not account for edema, amputation, pregnancy, or atypical body composition. Clinical drug dosing (especially chemotherapy, pediatric medications, and narrow-therapeutic-index agents) must be determined and verified by qualified healthcare professionals.',
        relatedToolsLabel: 'Related Health Tools',
        linkBmi: 'BMI Calculator',
        linkIdealWeight: 'Ideal Weight Calculator',
        linkBmr: 'BMR Calculator',
        linkTdee: 'TDEE Calculator',
        reportHeader: 'DevToolBox Body Surface Area (BSA) Report',
        reportDisclaimer:
          'Note: For reference only. Clinical medication dosing must be verified by qualified healthcare professionals.',
        errors: {
          invalid_unit: 'Invalid unit system selected. Please choose Metric or Imperial.',
          invalid_height:
            unit === 'metric'
              ? `Please enter a valid height between ${MIN_HEIGHT_CM} and ${MAX_HEIGHT_CM} cm.`
              : `Please enter a valid height between ${MIN_HEIGHT_IN} and ${MAX_HEIGHT_IN} in.`,
          invalid_weight:
            unit === 'metric'
              ? `Please enter a valid weight between ${MIN_WEIGHT_KG} and ${MAX_WEIGHT_KG} kg.`
              : `Please enter a valid weight between ${MIN_WEIGHT_LB} and ${MAX_WEIGHT_LB} lb.`,
        } as Record<BsaErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        presetsLabel: 'プリセット',
        presetNames: {
          adult_avg: '標準成人 (170cm / 63kg)',
          adult_male: '成人男性目安 (175cm / 72kg)',
          adult_female: '成人女性目安 (162cm / 55kg)',
          child: '小児目安 (120cm / 24kg)',
          infant: '乳幼児目安 (68cm / 8kg)',
          imperial_sample: 'ヤードポンド (69in / 154lb)',
        },
        resetBtn: 'リセット',
        copySummary: 'レポートをコピー',
        inputTitle: '身体測定値の入力',
        unitLabel: '単位系',
        metricBtn: 'メートル法 (cm / kg)',
        imperialBtn: 'ヤード・ポンド法 (in / lb)',
        heightLabel: '身長',
        weightLabel: '体重',
        heightUnitMetric: 'cm',
        heightUnitImperial: 'in',
        weightUnitMetric: 'kg',
        weightUnitImperial: 'lb',
        rangeHint: (min: number, max: number, u: string) => `有効範囲: ${min}〜${max} ${u}`,
        convertedReadout: '換算値',
        summaryTitle: '体表面積 (BSA) 総合結果',
        meanLabel: '3式平均 BSA',
        rangeLabel: '算出範囲',
        spreadLabel: '最大差',
        bmiLabel: '参考 BMI',
        adultRefTitle: `成人平均値（約 ${ADULT_AVERAGE_BSA_M2} m²）との比較`,
        adultRefSub: `一般的な成人目安: 約 ${ADULT_AVERAGE_BSA_M2} m²（女性 約 ${ADULT_FEMALE_REFERENCE_BSA_M2} m² / 男性 約 ${ADULT_MALE_REFERENCE_BSA_M2} m²）`,
        adultLevelLabels: {
          below: '成人平均 1.7 m² 未満',
          near: '成人平均 1.7 m² 前後 (±5%)',
          above: '成人平均 1.7 m² 超',
        } as Record<BsaAdultComparisonLevel, string>,
        diffLabel: '差',
        ratioLabel: '1.7 m² 比',
        scaleMinLabel: '0.3 m² (乳児)',
        scaleRefLabel: '1.7 m² 成人平均',
        scaleMaxLabel: '2.8 m²',
        formulasTitle: '3つの BSA 計算式比較と適用シーン',
        formulasSub: 'Mosteller・Du Bois・Haycock の算出結果を並列比較',
        colFormula: '計算式',
        colResult: 'BSA (m²)',
        colPrecise: '小数第3位',
        colVsMean: '平均差',
        colVsAdult: '1.7 m² 差',
        colScenario: '適用シーン・特徴',
        equationLabel: '数式',
        substitutedLabel: '代入式',
        formulaMeta: {
          mosteller: {
            title: 'Mosteller 式 (1987)',
            badge: '臨床標準・汎用',
            equation: '√(身長(cm) × 体重(kg) / 3600)',
            scenario:
              '最も簡便で、成人から小児まで幅広く安定するため、抗がん剤投与量計算など日常臨床で最もよく用いられます。',
          },
          dubois: {
            title: 'Du Bois & Du Bois 式 (1916)',
            badge: '古典的成人基準',
            equation: '0.007184 × 体重(kg)^0.425 × 身長(cm)^0.725',
            scenario:
              '心係数 (CI) や腎機能 (GFR) 補正など生理学分野の古典的標準。ただし乳幼児や極端な体格ではやや低めに算出される傾向があります。',
          },
          haycock: {
            title: 'Haycock 式 (1978)',
            badge: '小児・広範囲対応',
            equation: '0.024265 × 体重(kg)^0.5378 × 身長(cm)^0.3964',
            scenario:
              '新生児・乳幼児・小児から成人まで幾何学的に検証された式で、小児科領域や幅広い体格で精度が高いとされています。',
          },
        } as Record<
          BsaFormulaId,
          { title: string; badge: string; equation: string; scenario: string }
        >,
        disclaimerTitle: '医療・臨床利用に関する重要事項',
        disclaimerText:
          '本ツールの計算結果は医学・薬学の学習や健康管理の参考情報であり、医療判断の代替にはなりません。浮腫・切断・妊娠等の条件は考慮されません。臨床での薬剤投与量（特に抗がん剤・小児薬・治療域の狭い薬剤）は必ず医師・薬剤師等の専門家が確認・決定してください。',
        relatedToolsLabel: '関連健康ツール',
        linkBmi: 'BMI 計算機',
        linkIdealWeight: '理想体重計算機',
        linkBmr: '基礎代謝量 (BMR) 計算機',
        linkTdee: 'TDEE 消費カロリー計算機',
        reportHeader: 'DevToolBox 体表面積 (BSA) 計算レポート',
        reportDisclaimer:
          '注記: 本結果は参考値です。臨床での薬剤投与量は必ず専門医療従事者が確認してください。',
        errors: {
          invalid_unit: '単位系が無効です。メートル法またはヤード・ポンド法を選択してください。',
          invalid_height:
            unit === 'metric'
              ? `身長は ${MIN_HEIGHT_CM}〜${MAX_HEIGHT_CM} cm の範囲で入力してください。`
              : `身長は ${MIN_HEIGHT_IN}〜${MAX_HEIGHT_IN} in の範囲で入力してください。`,
          invalid_weight:
            unit === 'metric'
              ? `体重は ${MIN_WEIGHT_KG}〜${MAX_WEIGHT_KG} kg の範囲で入力してください。`
              : `体重は ${MIN_WEIGHT_LB}〜${MAX_WEIGHT_LB} lb の範囲で入力してください。`,
        } as Record<BsaErrorCode, string>,
      }
    }

    return {
      presetsLabel: '快捷预设',
      presetNames: {
        adult_avg: '成人均值参考 (170cm / 63kg)',
        adult_male: '成年男性 (175cm / 72kg)',
        adult_female: '成年女性 (162cm / 55kg)',
        child: '儿童参考 (120cm / 24kg)',
        infant: '婴幼儿参考 (68cm / 8kg)',
        imperial_sample: '英制示例 (69in / 154lb)',
      },
      resetBtn: '重置',
      copySummary: '复制报告',
      inputTitle: '身高与体重输入',
      unitLabel: '单位制',
      metricBtn: '公制 (cm / kg)',
      imperialBtn: '英制 (in / lb)',
      heightLabel: '身高',
      weightLabel: '体重',
      heightUnitMetric: 'cm',
      heightUnitImperial: 'in',
      weightUnitMetric: 'kg',
      weightUnitImperial: 'lb',
      rangeHint: (min: number, max: number, u: string) => `有效范围：${min}–${max} ${u}`,
      convertedReadout: '单位对照',
      summaryTitle: '体表面积 (BSA) 测算总览',
      meanLabel: '三公式均值 BSA',
      rangeLabel: '三式结果区间',
      spreadLabel: '公式最大差值',
      bmiLabel: '参考 BMI',
      adultRefTitle: `与成人平均值（约 ${ADULT_AVERAGE_BSA_M2} m²）对照`,
      adultRefSub: `一般成人参考均值约 ${ADULT_AVERAGE_BSA_M2} m²（成年女性约 ${ADULT_FEMALE_REFERENCE_BSA_M2} m²，成年男性约 ${ADULT_MALE_REFERENCE_BSA_M2} m²）`,
      adultLevelLabels: {
        below: '低于成人平均值 1.7 m²',
        near: '接近成人平均值 1.7 m²（±5% 内）',
        above: '高于成人平均值 1.7 m²',
      } as Record<BsaAdultComparisonLevel, string>,
      diffLabel: '差值',
      ratioLabel: '占 1.7 m² 比例',
      scaleMinLabel: '0.3 m²（婴儿）',
      scaleRefLabel: '1.7 m² 成人均值',
      scaleMaxLabel: '2.8 m²',
      formulasTitle: '三种 BSA 计算公式对比与适用场景',
      formulasSub: '同步展示 Mosteller、Du Bois、Haycock 计算结果及临床适用特点',
      colFormula: '计算公式',
      colResult: 'BSA (m²)',
      colPrecise: '三位小数',
      colVsMean: '与均值差',
      colVsAdult: '与 1.7 m² 差',
      colScenario: '适用场景说明',
      equationLabel: '标准公式',
      substitutedLabel: '代入算式',
      formulaMeta: {
        mosteller: {
          title: 'Mosteller 公式 (1987)',
          badge: '临床最常用',
          equation: '√(身高(cm) × 体重(kg) / 3600)',
          scenario:
            '形式最简洁，成人与儿童均适用，在肿瘤化疗药物按体表面积给药及常规临床快速估算中最为普及。',
        },
        dubois: {
          title: 'Du Bois & Du Bois 公式 (1916)',
          badge: '经典成人基准',
          equation: '0.007184 × 体重(kg)^0.425 × 身高(cm)^0.725',
          scenario:
            '最早建立的经典标准，广泛用于心指数（CI）、肾小球滤过率（GFR）标准化及成人临床研究；对婴幼儿或极小体型可能略偏低估。',
        },
        haycock: {
          title: 'Haycock 公式 (1978)',
          badge: '儿科与全年龄段',
          equation: '0.024265 × 体重(kg)^0.5378 × 身高(cm)^0.3964',
          scenario:
            '基于新生儿、婴幼儿、儿童及成人几何测量验证，在儿科患者及体重/身高比例差异较大的人群中表现更稳健。',
        },
      } as Record<
        BsaFormulaId,
        { title: string; badge: string; equation: string; scenario: string }
      >,
      disclaimerTitle: '重要医疗与临床免责提示',
      disclaimerText:
        '本工具计算结果仅供医学/药学学习与健康自查参考。不同经验公式之间存在一定差异，且未计入水肿、截肢、妊娠或特殊体成分等情形。临床用药剂量（尤其是化疗药物、儿科用药及治疗窗较窄药物）必须由执业医师或临床药师结合患者具体情况核定。',
      relatedToolsLabel: '相关健康计算工具',
      linkBmi: 'BMI 身体质量指数计算器',
      linkIdealWeight: '理想体重计算器',
      linkBmr: '基础代谢率 BMR 计算器',
      linkTdee: 'TDEE 每日总消耗计算器',
      reportHeader: 'DevToolBox 体表面积（BSA）计算报告',
      reportDisclaimer: '提示：以上结果仅供参考，临床用药剂量须由专业人员核定。',
      errors: {
        invalid_unit: '单位制参数无效，请选择公制或英制。',
        invalid_height:
          unit === 'metric'
            ? `请输入 ${MIN_HEIGHT_CM}–${MAX_HEIGHT_CM} cm 之间的有效身高。`
            : `请输入 ${MIN_HEIGHT_IN}–${MAX_HEIGHT_IN} in 之间的有效身高。`,
        invalid_weight:
          unit === 'metric'
            ? `请输入 ${MIN_WEIGHT_KG}–${MAX_WEIGHT_KG} kg 之间的有效体重。`
            : `请输入 ${MIN_WEIGHT_LB}–${MAX_WEIGHT_LB} lb 之间的有效体重。`,
      } as Record<BsaErrorCode, string>,
    }
  }, [language, unit])

  const heightMin = unit === 'metric' ? MIN_HEIGHT_CM : MIN_HEIGHT_IN
  const heightMax = unit === 'metric' ? MAX_HEIGHT_CM : MAX_HEIGHT_IN
  const heightStep = unit === 'metric' ? 1 : 0.5
  const heightUnitLabel = unit === 'metric' ? ui.heightUnitMetric : ui.heightUnitImperial

  const weightMin = unit === 'metric' ? MIN_WEIGHT_KG : MIN_WEIGHT_LB
  const weightMax = unit === 'metric' ? MAX_WEIGHT_KG : MAX_WEIGHT_LB
  const weightStep = unit === 'metric' ? 0.5 : 1
  const weightUnitLabel = unit === 'metric' ? ui.weightUnitMetric : ui.weightUnitImperial

  const handleUnitSwitch = (nextUnit: BsaUnitSystem) => {
    if (nextUnit === unit) return
    const parsedH = Number(heightInput)
    const parsedW = Number(weightInput)

    const nextHeightMin = nextUnit === 'metric' ? MIN_HEIGHT_CM : MIN_HEIGHT_IN
    const nextHeightMax = nextUnit === 'metric' ? MAX_HEIGHT_CM : MAX_HEIGHT_IN
    const nextWeightMin = nextUnit === 'metric' ? MIN_WEIGHT_KG : MIN_WEIGHT_LB
    const nextWeightMax = nextUnit === 'metric' ? MAX_WEIGHT_KG : MAX_WEIGHT_LB

    const convertedH =
      Number.isFinite(parsedH) && heightInput.trim() !== ''
        ? convertHeightValue(parsedH, unit, nextUnit)
        : nextUnit === 'metric'
          ? 170
          : 66.9
    const convertedW =
      Number.isFinite(parsedW) && weightInput.trim() !== ''
        ? convertWeightValue(parsedW, unit, nextUnit)
        : nextUnit === 'metric'
          ? 63
          : 138.9

    setUnit(nextUnit)
    setHeightInput(String(clamp(convertedH, nextHeightMin, nextHeightMax)))
    setWeightInput(String(clamp(convertedW, nextWeightMin, nextWeightMax)))
  }

  const applyPreset = (preset: BsaPreset) => {
    setUnit(preset.unit)
    setHeightInput(String(preset.height))
    setWeightInput(String(preset.weight))
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
  }

  const data = 'data' in result ? result.data : null
  const calcError = 'error' in result ? result.error : null

  const sliderHeightVal = clamp(
    Number.isFinite(Number(heightInput)) && heightInput.trim() !== ''
      ? Number(heightInput)
      : heightMin,
    heightMin,
    heightMax
  )
  const sliderWeightVal = clamp(
    Number.isFinite(Number(weightInput)) && weightInput.trim() !== ''
      ? Number(weightInput)
      : weightMin,
    weightMin,
    weightMax
  )

  const copyReportText = useMemo(() => {
    if (!data) return ''
    const lines = [
      ui.reportHeader,
      `${ui.heightLabel}: ${data.heightCm} cm (${data.heightIn} in / ${formatFeetInches(data.heightIn)})`,
      `${ui.weightLabel}: ${data.weightKg} kg (${data.weightLb} lb)`,
      `${ui.meanLabel}: ${data.meanBsa.toFixed(2)} m² (${data.meanBsa3.toFixed(3)} m²)`,
      ...data.formulas.map(
        f =>
          `- ${ui.formulaMeta[f.id].title}: ${f.bsa.toFixed(2)} m² (${f.bsa3.toFixed(3)} m², ${formatSigned(f.diffFromAdultAvg, 2)} m² / ${formatSigned(f.percentVsAdultAvg, 1)}% vs ${ADULT_AVERAGE_BSA_M2} m²)`
      ),
      `${ui.adultRefTitle}: ${data.adultComparison.diffM2 === 0 ? '0.00' : formatSigned(data.adultComparison.diffM2, 2)} m² (${formatSigned(data.adultComparison.percentDiff, 1)}%) - ${ui.adultLevelLabels[data.adultComparison.level]}`,
      ui.reportDisclaimer,
    ]
    return lines.join('\n')
  }, [data, ui])

  const formulaCardStyles: Record<
    BsaFormulaId,
    { border: string; badge: string; text: string; bar: string }
  > = {
    mosteller: {
      border: 'border-brand-200 dark:border-brand-800/80 bg-brand-50/40 dark:bg-brand-950/20',
      badge:
        'bg-brand-100 text-brand-700 dark:bg-brand-900/60 dark:text-brand-300 border-brand-200 dark:border-brand-800',
      text: 'text-brand-600 dark:text-brand-400',
      bar: 'bg-brand-500',
    },
    dubois: {
      border: 'border-indigo-200 dark:border-indigo-800/80 bg-indigo-50/40 dark:bg-indigo-950/20',
      badge:
        'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
      text: 'text-indigo-600 dark:text-indigo-400',
      bar: 'bg-indigo-500',
    },
    haycock: {
      border: 'border-emerald-200 dark:border-emerald-800/80 bg-emerald-50/40 dark:bg-emerald-950/20',
      badge:
        'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
      text: 'text-emerald-600 dark:text-emerald-400',
      bar: 'bg-emerald-500',
    },
  }

  const levelBadgeStyles: Record<BsaAdultComparisonLevel, string> = {
    below:
      'bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300 border-sky-200 dark:border-sky-800',
    near:
      'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    above:
      'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300 border-amber-200 dark:border-amber-800',
  }

  // Scale position helper (0.3 m² .. 2.8 m²)
  const scaleMin = 0.3
  const scaleMax = 2.8
  const toScalePercent = (val: number) =>
    clamp(((val - scaleMin) / (scaleMax - scaleMin)) * 100, 0, 100)

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Top Action Bar: Presets + Reset + Copy */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {ui.presetsLabel}:
            </span>
            {BSA_PRESETS.map(preset => (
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
              label={ui.copySummary}
              className="border border-gray-200 dark:border-gray-700"
            />
          </div>
        </div>

        {/* Input Card */}
        <div className="card p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Ruler className="w-4 h-4 text-brand-500" />
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {ui.inputTitle}
              </h2>
            </div>

            {/* Unit System Switch */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {ui.unitLabel}:
              </span>
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 p-0.5 bg-gray-100/80 dark:bg-gray-800/80">
                <button
                  type="button"
                  onClick={() => handleUnitSwitch('metric')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                    unit === 'metric'
                      ? 'bg-white dark:bg-gray-900 text-brand-600 dark:text-brand-400 shadow-sm'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                  }`}
                >
                  {ui.metricBtn}
                </button>
                <button
                  type="button"
                  onClick={() => handleUnitSwitch('imperial')}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                    unit === 'imperial'
                      ? 'bg-white dark:bg-gray-900 text-brand-600 dark:text-brand-400 shadow-sm'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
                  }`}
                >
                  {ui.imperialBtn}
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Height Input */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="bsa-height-input"
                  className="text-sm font-medium text-gray-700 dark:text-gray-300"
                >
                  {ui.heightLabel} ({heightUnitLabel})
                </label>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.rangeHint(heightMin, heightMax, heightUnitLabel)}
                </span>
              </div>
              <div className="relative">
                <input
                  id="bsa-height-input"
                  type="number"
                  inputMode="decimal"
                  min={heightMin}
                  max={heightMax}
                  step={heightStep}
                  value={heightInput}
                  onChange={e => setHeightInput(e.target.value)}
                  className="input pr-12 font-mono"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-gray-400">
                  {heightUnitLabel}
                </span>
              </div>
              <input
                type="range"
                min={heightMin}
                max={heightMax}
                step={heightStep}
                value={sliderHeightVal}
                onChange={e => setHeightInput(e.target.value)}
                aria-label={ui.heightLabel}
                className="w-full accent-brand-500 cursor-pointer"
              />
              {data && (
                <div className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                  {ui.convertedReadout}: {data.heightCm} cm · {data.heightIn} in (
                  {formatFeetInches(data.heightIn)})
                </div>
              )}
            </div>

            {/* Weight Input */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="bsa-weight-input"
                  className="text-sm font-medium text-gray-700 dark:text-gray-300"
                >
                  {ui.weightLabel} ({weightUnitLabel})
                </label>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.rangeHint(weightMin, weightMax, weightUnitLabel)}
                </span>
              </div>
              <div className="relative">
                <input
                  id="bsa-weight-input"
                  type="number"
                  inputMode="decimal"
                  min={weightMin}
                  max={weightMax}
                  step={weightStep}
                  value={weightInput}
                  onChange={e => setWeightInput(e.target.value)}
                  className="input pr-12 font-mono"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-gray-400">
                  {weightUnitLabel}
                </span>
              </div>
              <input
                type="range"
                min={weightMin}
                max={weightMax}
                step={weightStep}
                value={sliderWeightVal}
                onChange={e => setWeightInput(e.target.value)}
                aria-label={ui.weightLabel}
                className="w-full accent-brand-500 cursor-pointer"
              />
              {data && (
                <div className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                  {ui.convertedReadout}: {data.weightKg} kg · {data.weightLb} lb
                </div>
              )}
            </div>
          </div>

          {/* Explicit Error Banner */}
          {calcError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-xl border border-rose-200 dark:border-rose-800/80 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 text-sm"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <div>
                <span className="font-mono text-xs mr-2 px-1.5 py-0.5 rounded bg-rose-100 dark:bg-rose-900/60">
                  {calcError}
                </span>
                <span>{ui.errors[calcError]}</span>
              </div>
            </div>
          )}
        </div>

        {/* Results */}
        {data && (
          <>
            {/* Summary + Adult 1.7 m² Comparison */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Main BSA Overview Card */}
              <div className="lg:col-span-5 card p-5 sm:p-6 flex flex-col justify-between gap-4">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-brand-500" />
                  <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                    {ui.summaryTitle}
                  </h2>
                </div>

                <div>
                  <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {ui.meanLabel}
                  </div>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="text-4xl font-bold tracking-tight font-mono text-brand-600 dark:text-brand-400">
                      {data.meanBsa.toFixed(2)}
                    </span>
                    <span className="text-base font-medium text-gray-500 dark:text-gray-400">
                      m²
                    </span>
                    <span className="text-xs font-mono text-gray-400 dark:text-gray-500">
                      ({data.meanBsa3.toFixed(3)} m²)
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 pt-3 border-t border-gray-100 dark:border-gray-800">
                  <div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">{ui.rangeLabel}</div>
                    <div className="mt-0.5 text-sm font-semibold font-mono text-gray-900 dark:text-gray-100">
                      {data.minBsa.toFixed(2)}–{data.maxBsa.toFixed(2)} m²
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">{ui.spreadLabel}</div>
                    <div className="mt-0.5 text-sm font-semibold font-mono text-gray-900 dark:text-gray-100">
                      {data.spreadBsa.toFixed(3)} m²
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-gray-500 dark:text-gray-400">{ui.bmiLabel}</div>
                    <div className="mt-0.5 text-sm font-semibold font-mono text-gray-900 dark:text-gray-100">
                      {data.bmi.toFixed(1)} kg/m²
                    </div>
                  </div>
                </div>
              </div>

              {/* Adult 1.7 m² Benchmark Comparison Card */}
              <div className="lg:col-span-7 card p-5 sm:p-6 flex flex-col justify-between gap-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Scale className="w-4 h-4 text-brand-500" />
                      <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                        {ui.adultRefTitle}
                      </h2>
                    </div>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {ui.adultRefSub}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${
                      levelBadgeStyles[data.adultComparison.level]
                    }`}
                  >
                    {ui.adultLevelLabels[data.adultComparison.level]}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800">
                    <div className="text-xs text-gray-500 dark:text-gray-400">{ui.diffLabel}</div>
                    <div className="mt-1 text-lg font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.adultComparison.diffM2 === 0
                        ? '0.00'
                        : formatSigned(data.adultComparison.diffM2, 2)}{' '}
                      m²
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800">
                    <div className="text-xs text-gray-500 dark:text-gray-400">{ui.ratioLabel}</div>
                    <div className="mt-1 text-lg font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.adultComparison.percentDiff === 0
                        ? '0.0'
                        : formatSigned(data.adultComparison.percentDiff, 1)}
                      %
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800">
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      {ADULT_AVERAGE_BSA_M2} m² = 100%
                    </div>
                    <div className="mt-1 text-lg font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.adultComparison.ratioPercent.toFixed(1)}%
                    </div>
                  </div>
                </div>

                {/* Visual Position Scale vs 1.7 m² */}
                <div className="space-y-1.5 pt-1">
                  <div className="relative h-3 rounded-full bg-gray-200 dark:bg-gray-800 overflow-visible">
                    {/* 1.7 m² adult average marker */}
                    <div
                      className="absolute top-1/2 -translate-y-1/2 w-0.5 h-5 bg-gray-500 dark:bg-gray-400 z-10"
                      style={{ left: `${toScalePercent(ADULT_AVERAGE_BSA_M2)}%` }}
                      title={`${ADULT_AVERAGE_BSA_M2} m²`}
                    />
                    {/* Fill bar up to current mean BSA */}
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sky-500 via-brand-500 to-emerald-500 transition-all duration-300"
                      style={{ width: `${toScalePercent(data.meanBsa3)}%` }}
                    />
                    {/* Current marker dot */}
                    <div
                      className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-brand-600 border-2 border-white dark:border-gray-900 shadow z-20 transition-all duration-300"
                      style={{ left: `${toScalePercent(data.meanBsa3)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400">
                    <span>{ui.scaleMinLabel}</span>
                    <span className="font-medium text-gray-700 dark:text-gray-300">
                      {ui.scaleRefLabel}
                    </span>
                    <span>{ui.scaleMaxLabel}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 3-Formula Cards */}
            <div className="card p-5 sm:p-6 space-y-5">
              <div>
                <div className="flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-brand-500" />
                  <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                    {ui.formulasTitle}
                  </h2>
                </div>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{ui.formulasSub}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {data.formulas.map(item => {
                  const meta = ui.formulaMeta[item.id]
                  const style = formulaCardStyles[item.id]
                  const barWidth = clamp((item.rawBsa / Math.max(data.maxBsa, 0.1)) * 100, 12, 100)

                  let substituted = ''
                  if (item.id === 'mosteller') {
                    substituted = `√(${data.heightCm} × ${data.weightKg} / 3600)`
                  } else if (item.id === 'dubois') {
                    substituted = `0.007184 × ${data.weightKg}^0.425 × ${data.heightCm}^0.725`
                  } else {
                    substituted = `0.024265 × ${data.weightKg}^0.5378 × ${data.heightCm}^0.3964`
                  }

                  return (
                    <div
                      key={item.id}
                      className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${style.border}`}
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                            {meta.title}
                          </h3>
                          <span
                            className={`px-2 py-0.5 text-[11px] font-medium rounded-full border flex-shrink-0 ${style.badge}`}
                          >
                            {meta.badge}
                          </span>
                        </div>

                        <div className="flex items-baseline gap-2">
                          <span className={`text-3xl font-bold font-mono ${style.text}`}>
                            {item.bsa.toFixed(2)}
                          </span>
                          <span className="text-sm text-gray-500 dark:text-gray-400">m²</span>
                          <span className="text-xs font-mono text-gray-400 dark:text-gray-500">
                            ({item.bsa3.toFixed(3)})
                          </span>
                        </div>

                        {/* Relative comparison bar */}
                        <div className="h-1.5 rounded-full bg-gray-200/80 dark:bg-gray-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${style.bar} transition-all duration-300`}
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>

                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600 dark:text-gray-300 font-mono">
                          <span>
                            {ui.colVsMean}: {formatSigned(item.diffFromMean, 3)} m²
                          </span>
                          <span>
                            {ui.colVsAdult}: {formatSigned(item.diffFromAdultAvg, 2)} m² (
                            {formatSigned(item.percentVsAdultAvg, 1)}%)
                          </span>
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-gray-200/60 dark:border-gray-700/60 space-y-2 text-xs">
                        <div>
                          <span className="font-medium text-gray-500 dark:text-gray-400">
                            {ui.equationLabel}:{' '}
                          </span>
                          <code className="font-mono text-gray-700 dark:text-gray-300 break-all">
                            {meta.equation}
                          </code>
                        </div>
                        <div>
                          <span className="font-medium text-gray-500 dark:text-gray-400">
                            {ui.substitutedLabel}:{' '}
                          </span>
                          <code className="font-mono text-gray-700 dark:text-gray-300 break-all">
                            {substituted}
                          </code>
                        </div>
                        <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                          {meta.scenario}
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Compact Comparison Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-4 font-medium">{ui.colFormula}</th>
                      <th className="py-2 pr-4 font-medium">{ui.colResult}</th>
                      <th className="py-2 pr-4 font-medium">{ui.colPrecise}</th>
                      <th className="py-2 pr-4 font-medium">{ui.colVsMean}</th>
                      <th className="py-2 pr-4 font-medium">{ui.colVsAdult}</th>
                      <th className="py-2 font-medium">{ui.colScenario}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                    {data.formulas.map(item => (
                      <tr key={item.id}>
                        <td className="py-2.5 pr-4 font-medium text-gray-900 dark:text-gray-100 whitespace-nowrap">
                          {ui.formulaMeta[item.id].title}
                        </td>
                        <td className="py-2.5 pr-4 font-mono font-semibold text-gray-900 dark:text-gray-100 whitespace-nowrap">
                          {item.bsa.toFixed(2)} m²
                        </td>
                        <td className="py-2.5 pr-4 font-mono text-gray-600 dark:text-gray-300 whitespace-nowrap">
                          {item.bsa3.toFixed(3)} m²
                        </td>
                        <td className="py-2.5 pr-4 font-mono text-gray-600 dark:text-gray-300 whitespace-nowrap">
                          {formatSigned(item.diffFromMean, 3)} m²
                        </td>
                        <td className="py-2.5 pr-4 font-mono text-gray-600 dark:text-gray-300 whitespace-nowrap">
                          {formatSigned(item.diffFromAdultAvg, 2)} m² (
                          {formatSigned(item.percentVsAdultAvg, 1)}%)
                        </td>
                        <td className="py-2.5 text-xs text-gray-600 dark:text-gray-400">
                          {ui.formulaMeta[item.id].badge}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* Clinical Disclaimer */}
        <div className="rounded-xl border border-amber-200 dark:border-amber-800/80 bg-amber-50/70 dark:bg-amber-950/25 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs leading-relaxed text-amber-900 dark:text-amber-200">
            <div className="font-semibold">{ui.disclaimerTitle}</div>
            <p>{ui.disclaimerText}</p>
          </div>
        </div>

        {/* Related Tools */}
        <div className="card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-medium text-gray-500 dark:text-gray-400">
            <Info className="w-4 h-4 text-brand-500" />
            <span>{ui.relatedToolsLabel}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/misc/bmi-calculator"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-700 dark:text-gray-300 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
            >
              <span>{ui.linkBmi}</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
            <Link
              to="/misc/ideal-weight-calculator"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-700 dark:text-gray-300 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
            >
              <span>{ui.linkIdealWeight}</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
            <Link
              to="/misc/bmr-calculator"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-700 dark:text-gray-300 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
            >
              <span>{ui.linkBmr}</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
            <Link
              to="/misc/tdee-calculator"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-xs font-medium text-gray-700 dark:text-gray-300 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
            >
              <span>{ui.linkTdee}</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
