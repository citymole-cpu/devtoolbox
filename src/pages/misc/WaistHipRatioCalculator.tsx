import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  MAX_HEIGHT_CM,
  MAX_HEIGHT_IN,
  MAX_HIP_CM,
  MAX_HIP_IN,
  MAX_WAIST_CM,
  MAX_WAIST_IN,
  MIN_HEIGHT_CM,
  MIN_HEIGHT_IN,
  MIN_HIP_CM,
  MIN_HIP_IN,
  MIN_WAIST_CM,
  MIN_WAIST_IN,
  WHR_THRESHOLDS,
  WHTR_HEALTHY_THRESHOLD,
  WHTR_THRESHOLDS,
  convertLengthValue,
  parseAndCalculateWaistHipRatio,
  type WhrErrorCode,
  type WhrGender,
  type WhrRiskCategory,
  type WhrUnitSystem,
  type WhrWarningCode,
  type WhtrCategory,
} from '../../lib/waistHipRatioCalculator'
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Info,
  RotateCcw,
  Ruler,
  Scale,
  Target,
  X,
} from 'lucide-react'

interface WhrPreset {
  id: 'male_healthy' | 'male_elevated' | 'female_healthy' | 'imperial_sample'
  unit: WhrUnitSystem
  gender: WhrGender
  waist: number
  hip: number
  height: number | null
}

const PRESETS: readonly WhrPreset[] = [
  {
    id: 'male_healthy',
    unit: 'metric',
    gender: 'male',
    waist: 82,
    hip: 96,
    height: 175,
  },
  {
    id: 'male_elevated',
    unit: 'metric',
    gender: 'male',
    waist: 95,
    hip: 98,
    height: 174,
  },
  {
    id: 'female_healthy',
    unit: 'metric',
    gender: 'female',
    waist: 68,
    hip: 93,
    height: 163,
  },
  {
    id: 'imperial_sample',
    unit: 'imperial',
    gender: 'female',
    waist: 28,
    hip: 37,
    height: 65,
  },
] as const

const DEFAULT_PRESET = PRESETS[0]

const WHR_GAUGE_MIN = 0.6
const WHR_GAUGE_MAX = 1.2

const WHTR_BAR_MIN = 0.3
const WHTR_BAR_MAX = 0.75

const WHR_STYLE: Record<
  WhrRiskCategory,
  {
    text: string
    bg: string
    border: string
    bar: string
    hex: string
  }
> = {
  low: {
    text: 'text-emerald-600 dark:text-emerald-400',
    bg: 'bg-emerald-50 dark:bg-emerald-950/40',
    border: 'border-emerald-200 dark:border-emerald-800',
    bar: 'bg-emerald-500',
    hex: '#10b981',
  },
  moderate: {
    text: 'text-amber-600 dark:text-amber-400',
    bg: 'bg-amber-50 dark:bg-amber-950/40',
    border: 'border-amber-200 dark:border-amber-800',
    bar: 'bg-amber-500',
    hex: '#f59e0b',
  },
  high: {
    text: 'text-rose-600 dark:text-rose-400',
    bg: 'bg-rose-50 dark:bg-rose-950/40',
    border: 'border-rose-200 dark:border-rose-800',
    bar: 'bg-rose-500',
    hex: '#f43f5e',
  },
}

const WHTR_STYLE: Record<
  WhtrCategory,
  {
    text: string
    bg: string
    border: string
    bar: string
    hex: string
  }
> = {
  lean: {
    text: 'text-sky-600 dark:text-sky-400',
    bg: 'bg-sky-50 dark:bg-sky-950/40',
    border: 'border-sky-200 dark:border-sky-800',
    bar: 'bg-sky-500',
    hex: '#0ea5e9',
  },
  healthy: {
    text: 'text-emerald-600 dark:text-emerald-400',
    bg: 'bg-emerald-50 dark:bg-emerald-950/40',
    border: 'border-emerald-200 dark:border-emerald-800',
    bar: 'bg-emerald-500',
    hex: '#10b981',
  },
  increased: {
    text: 'text-amber-600 dark:text-amber-400',
    bg: 'bg-amber-50 dark:bg-amber-950/40',
    border: 'border-amber-200 dark:border-amber-800',
    bar: 'bg-amber-500',
    hex: '#f59e0b',
  },
  high: {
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

function ratioToPercent(val: number, min: number, max: number): number {
  const clamped = clamp(val, min, max)
  return ((clamped - min) / (max - min)) * 100
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180
  return {
    x: cx + r * Math.cos(rad),
    y: cy - r * Math.sin(rad),
  }
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startVal: number,
  endVal: number
): string {
  const startPct = ratioToPercent(startVal, WHR_GAUGE_MIN, WHR_GAUGE_MAX) / 100
  const endPct = ratioToPercent(endVal, WHR_GAUGE_MIN, WHR_GAUGE_MAX) / 100
  const startAngle = 180 - startPct * 180
  const endAngle = 180 - endPct * 180
  const start = polarToCartesian(cx, cy, r, startAngle)
  const end = polarToCartesian(cx, cy, r, endAngle)
  const largeArcFlag = startAngle - endAngle > 180 ? 1 : 0
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArcFlag} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`
}

export default function WaistHipRatioCalculator() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<WhrUnitSystem>(DEFAULT_PRESET.unit)
  const [gender, setGender] = useState<WhrGender>(DEFAULT_PRESET.gender)
  const [waistInput, setWaistInput] = useState<string>(String(DEFAULT_PRESET.waist))
  const [hipInput, setHipInput] = useState<string>(String(DEFAULT_PRESET.hip))
  const [heightInput, setHeightInput] = useState<string>(
    DEFAULT_PRESET.height !== null ? String(DEFAULT_PRESET.height) : ''
  )

  const result = useMemo(
    () =>
      parseAndCalculateWaistHipRatio({
        unit,
        gender,
        waist: waistInput,
        hip: hipInput,
        height: heightInput,
      }),
    [unit, gender, waistInput, hipInput, heightInput]
  )

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        presetsLabel: 'Quick Presets',
        presetNames: {
          male_healthy: 'Male 82 / 96 cm',
          male_elevated: 'Male 95 / 98 cm',
          female_healthy: 'Female 68 / 93 cm',
          imperial_sample: 'Imperial 28 / 37 in',
        } as Record<WhrPreset['id'], string>,
        resetBtn: 'Reset',
        copySummary: 'Copy Report',
        inputTitle: 'Body Circumferences',
        unitLabel: 'Unit System',
        metricBtn: 'Metric (cm)',
        imperialBtn: 'Imperial (in)',
        genderLabel: 'Gender (Determines WHO WHR Thresholds)',
        maleBtn: 'Male',
        femaleBtn: 'Female',
        waistLabel: 'Waist Circumference',
        hipLabel: 'Hip Circumference',
        heightLabel: 'Height (Optional · for WHtR)',
        heightOptionalBadge: 'Optional',
        heightPlaceholder: 'Leave blank to skip WHtR',
        clearHeight: 'Clear',
        lengthUnit: unit === 'metric' ? 'cm' : 'in',
        measureGuideTitle: 'How to Measure Accurately',
        measureGuidePoints: [
          'Waist: Measure horizontally at the narrowest part of your torso (typically just above the navel) after a normal exhale, without sucking in.',
          'Hip: Stand with feet together and measure horizontally around the widest part of the buttocks.',
          'Height (optional): Stand upright barefoot against a wall to also compute Waist-to-Height Ratio (WHtR).',
        ],
        whrScoreTitle: 'Waist-to-Hip Ratio (WHR)',
        whrFormula: 'WHR = Waist ÷ Hip',
        whrCategories: {
          low: 'Low Risk',
          moderate: 'Moderate Risk',
          high: 'High Risk',
        } as Record<WhrRiskCategory, string>,
        whrDeltaBelow: (diff: number, threshold: number) =>
          `${diff.toFixed(2)} below WHO threshold (${threshold.toFixed(2)})`,
        whrDeltaAbove: (diff: number, threshold: number) =>
          diff === 0
            ? `Right at WHO threshold (${threshold.toFixed(2)})`
            : `+${diff.toFixed(2)} above WHO threshold (${threshold.toFixed(2)})`,
        targetWaistWhr: (val: string, threshold: number) =>
          `For WHR < ${threshold.toFixed(2)} at current hip: waist < ${val}`,
        whtrSectionTitle: 'Waist-to-Height Ratio (WHtR)',
        whtrFormula: 'WHtR = Waist ÷ Height',
        whtrEmptyTitle: 'Height not entered (optional)',
        whtrEmptyDesc:
          'Enter height or drag the height slider on the left to calculate Waist-to-Height Ratio (WHtR < 0.50 healthy reference).',
        whtrCategories: {
          lean: 'Lean / Low',
          healthy: 'Healthy (< 0.50)',
          increased: 'Elevated Risk',
          high: 'High Risk',
        } as Record<WhtrCategory, string>,
        whtrDeltaBelow: (diff: number) =>
          `${diff.toFixed(2)} below 0.50 healthy boundary`,
        whtrDeltaAbove: (diff: number) =>
          diff === 0
            ? 'Right at 0.50 boundary'
            : `+${diff.toFixed(2)} above 0.50 healthy boundary`,
        targetWaistWhtr: (val: string) =>
          `To keep waist under half your height (WHtR < 0.50): waist < ${val}`,
        standardsTitle: 'Reference Thresholds & Classification',
        whrTableTitle: 'WHO WHR Risk Classification',
        whtrTableTitle: 'WHtR Common Cutoffs',
        tableHeaders: {
          tier: 'Risk Level',
          range: 'Ratio Range',
          status: 'Status',
        },
        currentBadge: 'Current',
        sourceNote:
          'Sources: World Health Organization (WHO, 2008) Waist Circumference and Waist–Hip Ratio Expert Consultation (< 0.90 men, < 0.85 women lower risk); Ashwell / NICE Waist-to-Height Ratio guidance (< 0.50 healthy boundary).',
        disclaimerText:
          'For reference only: Body shape ratios reflect central adiposity trends and cannot replace clinical evaluation, body composition scans, or medical diagnosis.',
        warnings: {
          waist_exceeds_hip:
            'Notice: Entered waist circumference is greater than hip circumference (WHR > 1.00). Calculation completed—please verify measurements if unintentional.',
          waist_exceeds_height:
            'Notice: Waist circumference is greater than or equal to height (WHtR ≥ 1.00). Please double-check your inputs.',
          extreme_whr_low:
            'Notice: WHR is unusually low (< 0.50). Please verify waist and hip units/values.',
          extreme_whr_high:
            'Notice: WHR is unusually high (> 1.50). Please verify waist and hip units/values.',
        } as Record<WhrWarningCode, string>,
        errors: {
          invalid_unit: 'Invalid unit system selected.',
          invalid_gender: 'Invalid gender selection.',
          invalid_waist:
            unit === 'metric'
              ? `Waist must be between ${MIN_WAIST_CM} and ${MAX_WAIST_CM} cm.`
              : `Waist must be between ${MIN_WAIST_IN} and ${MAX_WAIST_IN} in.`,
          invalid_hip:
            unit === 'metric'
              ? `Hip must be between ${MIN_HIP_CM} and ${MAX_HIP_CM} cm.`
              : `Hip must be between ${MIN_HIP_IN} and ${MAX_HIP_IN} in.`,
          invalid_height:
            unit === 'metric'
              ? `Height must be blank or between ${MIN_HEIGHT_CM} and ${MAX_HEIGHT_CM} cm.`
              : `Height must be blank or between ${MIN_HEIGHT_IN} and ${MAX_HEIGHT_IN} in.`,
        } as Record<WhrErrorCode, string>,
        relatedToolsLabel: 'Related Health Tools',
        bmiToolLink: 'BMI Calculator →',
        bodyFatToolLink: 'Body Fat Calculator →',
        idealWeightToolLink: 'Ideal Weight Calculator →',
        reportHeader: 'Waist-to-Hip & Waist-to-Height Ratio Report',
      }
    }

    if (language === 'ja-JP') {
      return {
        presetsLabel: 'クイック入力',
        presetNames: {
          male_healthy: '男性 82 / 96 cm',
          male_elevated: '男性 95 / 98 cm',
          female_healthy: '女性 68 / 93 cm',
          imperial_sample: 'インチ 28 / 37 in',
        } as Record<WhrPreset['id'], string>,
        resetBtn: 'リセット',
        copySummary: 'レポートをコピー',
        inputTitle: '身体測定値',
        unitLabel: '単位系',
        metricBtn: 'メートル法 (cm)',
        imperialBtn: 'ヤード・ポンド法 (in)',
        genderLabel: '性別（WHO WHR 判定基準に適用）',
        maleBtn: '男性',
        femaleBtn: '女性',
        waistLabel: 'ウエスト（腹囲）',
        hipLabel: 'ヒップ（尻囲）',
        heightLabel: '身長（任意 · WHtR 算出用）',
        heightOptionalBadge: '任意',
        heightPlaceholder: '空欄で WHtR をスキップ',
        clearHeight: 'クリア',
        lengthUnit: unit === 'metric' ? 'cm' : 'in',
        measureGuideTitle: '正しい測定方法',
        measureGuidePoints: [
          'ウエスト：軽く息を吐いたリラックス状態で、胴体の最も細い部分（通常はおへその少し上）を水平に測定します。',
          'ヒップ：足を揃えて立ち、お尻の最も張り出した（一番広い）部分を水平に測定します。',
          '身長（任意）：裸足でまっすぐ立って測定。入力するとウエスト身長比（WHtR）も同時に算出されます。',
        ],
        whrScoreTitle: 'ウエストヒップ比 (WHR)',
        whrFormula: 'WHR = ウエスト ÷ ヒップ',
        whrCategories: {
          low: '低リスク',
          moderate: '中リスク（注意）',
          high: '高リスク',
        } as Record<WhrRiskCategory, string>,
        whrDeltaBelow: (diff: number, threshold: number) =>
          `WHO 基準値 (${threshold.toFixed(2)}) より ${diff.toFixed(2)} 低い`,
        whrDeltaAbove: (diff: number, threshold: number) =>
          diff === 0
            ? `WHO 基準値 (${threshold.toFixed(2)}) と一致`
            : `WHO 基準値 (${threshold.toFixed(2)}) を +${diff.toFixed(2)} 超過`,
        targetWaistWhr: (val: string, threshold: number) =>
          `現在のヒップで WHR < ${threshold.toFixed(2)} の目安：ウエスト < ${val}`,
        whtrSectionTitle: 'ウエスト身長比 (WHtR)',
        whtrFormula: 'WHtR = ウエスト ÷ 身長',
        whtrEmptyTitle: '身長は未入力です（任意）',
        whtrEmptyDesc:
          '左側の身長欄に入力またはスライダーを動かすと、ウエスト身長比（WHtR < 0.50 が一般的目安）を算出します。',
        whtrCategories: {
          lean: '痩せ・低め',
          healthy: '標準・適正 (< 0.50)',
          increased: 'リスク上昇',
          high: '高リスク',
        } as Record<WhtrCategory, string>,
        whtrDeltaBelow: (diff: number) =>
          `適正基準 0.50 より ${diff.toFixed(2)} 低い`,
        whtrDeltaAbove: (diff: number) =>
          diff === 0
            ? '基準値 0.50 と一致'
            : `基準値 0.50 を +${diff.toFixed(2)} 超過`,
        targetWaistWhtr: (val: string) =>
          `身長の半分未満（WHtR < 0.50）に保つ目安：ウエスト < ${val}`,
        standardsTitle: '判定基準表と出典',
        whrTableTitle: 'WHO ウエストヒップ比 (WHR) 区分',
        whtrTableTitle: 'ウエスト身長比 (WHtR) 一般的目安',
        tableHeaders: {
          tier: 'リスク区分',
          range: '比の範囲',
          status: '状態',
        },
        currentBadge: '現在',
        sourceNote:
          '出典：世界保健機関（WHO, 2008）専門家会議報告（男性 < 0.90・女性 < 0.85 が低リスク目安）、および Ashwell / NICE ウエスト身長比指標（WHtR < 0.50 が一般的境界値）。',
        disclaimerText:
          '参考情報：本ツールの結果は健康傾向の目安であり、医学的診断や専門的な体組成検査に代わるものではありません。',
        warnings: {
          waist_exceeds_hip:
            '注意：ウエストがヒップを上回っています（WHR > 1.00）。計算は完了しましたが、入力値や測定位置に誤りがないかご確認ください。',
          waist_exceeds_height:
            '注意：ウエストが身長以上になっています（WHtR ≥ 1.00）。入力値をご確認ください。',
          extreme_whr_low:
            '注意：WHR が非常に低い値（< 0.50）です。数値や単位をご確認ください。',
          extreme_whr_high:
            '注意：WHR が非常に高い値（> 1.50）です。数値や単位をご確認ください。',
        } as Record<WhrWarningCode, string>,
        errors: {
          invalid_unit: '無効な単位系が選択されています。',
          invalid_gender: '無効な性別が選択されています。',
          invalid_waist:
            unit === 'metric'
              ? `ウエストは ${MIN_WAIST_CM}〜${MAX_WAIST_CM} cm の範囲で入力してください。`
              : `ウエストは ${MIN_WAIST_IN}〜${MAX_WAIST_IN} in の範囲で入力してください。`,
          invalid_hip:
            unit === 'metric'
              ? `ヒップは ${MIN_HIP_CM}〜${MAX_HIP_CM} cm の範囲で入力してください。`
              : `ヒップは ${MIN_HIP_IN}〜${MAX_HIP_IN} in の範囲で入力してください。`,
          invalid_height:
            unit === 'metric'
              ? `身長は空欄にするか ${MIN_HEIGHT_CM}〜${MAX_HEIGHT_CM} cm の範囲で入力してください。`
              : `身長は空欄にするか ${MIN_HEIGHT_IN}〜${MAX_HEIGHT_IN} in の範囲で入力してください。`,
        } as Record<WhrErrorCode, string>,
        relatedToolsLabel: '関連する健康計算ツール',
        bmiToolLink: 'BMI 計算機 →',
        bodyFatToolLink: '体脂肪率計算機 →',
        idealWeightToolLink: '理想体重計算機 →',
        reportHeader: 'ウエストヒップ比・ウエスト身長比レポート',
      }
    }

    return {
      presetsLabel: '快捷示例',
      presetNames: {
        male_healthy: '男性 82 / 96 cm',
        male_elevated: '男性 95 / 98 cm',
        female_healthy: '女性 68 / 93 cm',
        imperial_sample: '英制 28 / 37 in',
      } as Record<WhrPreset['id'], string>,
      resetBtn: '重置',
      copySummary: '复制报告',
      inputTitle: '围度与身高参数',
      unitLabel: '单位制',
      metricBtn: '公制 (cm)',
      imperialBtn: '英制 (in)',
      genderLabel: '性别（决定 WHO 腰臀比风险阈值）',
      maleBtn: '男性',
      femaleBtn: '女性',
      waistLabel: '腰围',
      hipLabel: '臀围',
      heightLabel: '身高（选填 · 用于计算腰高比）',
      heightOptionalBadge: '选填',
      heightPlaceholder: '留空则仅计算腰臀比',
      clearHeight: '清除',
      lengthUnit: unit === 'metric' ? 'cm' : 'in',
      measureGuideTitle: '标准测量方法说明',
      measureGuidePoints: [
        '腰围（量最细处）：双脚自然站立、平静呼气末勿刻意收腹，用软尺水平绕测腰部最细处（通常在肚脐上方约 1–2 cm 或肋骨下缘与髂嵴连线中点）。',
        '臀围（量最宽处）：双脚并拢直立，用软尺水平绕测臀部向后最突出、最宽大的一周。',
        '身高（选填）：赤脚直立靠墙测量；填写身高后将同步计算腰高比（WHtR）。',
      ],
      whrScoreTitle: '腰臀比 (WHR)',
      whrFormula: 'WHR = 腰围 ÷ 臀围',
      whrCategories: {
        low: '较低风险',
        moderate: '中等风险',
        high: '高风险',
      } as Record<WhrRiskCategory, string>,
      whrDeltaBelow: (diff: number, threshold: number) =>
        `低于 WHO 阈值 (${threshold.toFixed(2)}) ${diff.toFixed(2)}`,
      whrDeltaAbove: (diff: number, threshold: number) =>
        diff === 0
          ? `恰好处于 WHO 阈值 (${threshold.toFixed(2)})`
          : `高于 WHO 阈值 (${threshold.toFixed(2)}) +${diff.toFixed(2)}`,
      targetWaistWhr: (val: string, threshold: number) =>
        `按当前臀围达到 WHR < ${threshold.toFixed(2)}：腰围需 < ${val}`,
      whtrSectionTitle: '腰高比 (WHtR)',
      whtrFormula: 'WHtR = 腰围 ÷ 身高',
      whtrEmptyTitle: '未填写身高（可选）',
      whtrEmptyDesc:
        '在左侧填写身高或拖动身高滑块，即可同步评估腰高比（WHtR < 0.50 为常用健康界值）。',
      whtrCategories: {
        lean: '偏瘦 / 较低',
        healthy: '健康正常 (< 0.50)',
        increased: '中心肥胖风险升高',
        high: '高风险',
      } as Record<WhtrCategory, string>,
      whtrDeltaBelow: (diff: number) =>
        `低于 0.50 常用界值 ${diff.toFixed(2)}`,
      whtrDeltaAbove: (diff: number) =>
        diff === 0
          ? '恰好处于 0.50 界值'
          : `高于 0.50 常用界值 +${diff.toFixed(2)}`,
      targetWaistWhtr: (val: string) =>
        `满足「腰围小于身高一半」(WHtR < 0.50)：腰围需 < ${val}`,
      standardsTitle: '分级阈值参考与标准来源',
      whrTableTitle: 'WHO 腰臀比 (WHR) 分级标准',
      whtrTableTitle: '腰高比 (WHtR) 常用界值',
      tableHeaders: {
        tier: '风险分级',
        range: '比值范围',
        status: '当前状态',
      },
      currentBadge: '当前',
      sourceNote:
        '参考来源：世界卫生组织（WHO, 2008）腰围与腰臀比专家磋商报告（男性 < 0.90、女性 < 0.85 为较低代谢风险界值）；Ashwell / NICE 腰高比筛查建议（WHtR < 0.50 为常用界值）。',
      disclaimerText:
        '仅供参考：腰臀比与腰高比用于评估中心性脂肪分布趋势，受体型、骨骼及测量位置影响，不能替代临床诊断或专业体成分检测。',
      warnings: {
        waist_exceeds_hip:
          '提示：当前输入的腰围大于臀围（WHR > 1.00），已照常为您完成计算；若非刻意测量结果，请核对腰围与臀围数值及测量位置。',
        waist_exceeds_height:
          '提示：当前腰围大于或等于身高（WHtR ≥ 1.00），请核对输入数值与单位是否正确。',
        extreme_whr_low:
          '提示：腰臀比偏低（< 0.50），请确认腰围与臀围数值及单位一致。',
        extreme_whr_high:
          '提示：腰臀比极高（> 1.50），请确认腰围与臀围数值及单位一致。',
      } as Record<WhrWarningCode, string>,
      errors: {
        invalid_unit: '无效的单位制参数。',
        invalid_gender: '无效的性别选项。',
        invalid_waist:
          unit === 'metric'
            ? `请输入 ${MIN_WAIST_CM}–${MAX_WAIST_CM} cm 之间的有效正数腰围。`
            : `请输入 ${MIN_WAIST_IN}–${MAX_WAIST_IN} in 之间的有效正数腰围。`,
        invalid_hip:
          unit === 'metric'
            ? `请输入 ${MIN_HIP_CM}–${MAX_HIP_CM} cm 之间的有效正数臀围。`
            : `请输入 ${MIN_HIP_IN}–${MAX_HIP_IN} in 之间的有效正数臀围。`,
        invalid_height:
          unit === 'metric'
            ? `身高请留空或输入 ${MIN_HEIGHT_CM}–${MAX_HEIGHT_CM} cm 之间的有效正数。`
            : `身高请留空或输入 ${MIN_HEIGHT_IN}–${MAX_HEIGHT_IN} in 之间的有效正数。`,
      } as Record<WhrErrorCode, string>,
      relatedToolsLabel: '关联健康工具',
      bmiToolLink: '前往「BMI 计算器」 →',
      bodyFatToolLink: '前往「体脂率计算器」 →',
      idealWeightToolLink: '前往「理想体重计算器」 →',
      reportHeader: '腰臀比与腰高比计算报告',
    }
  }, [language, unit])

  const waistMin = unit === 'metric' ? MIN_WAIST_CM : MIN_WAIST_IN
  const waistMax = unit === 'metric' ? MAX_WAIST_CM : MAX_WAIST_IN
  const hipMin = unit === 'metric' ? MIN_HIP_CM : MIN_HIP_IN
  const hipMax = unit === 'metric' ? MAX_HIP_CM : MAX_HIP_IN
  const heightMin = unit === 'metric' ? MIN_HEIGHT_CM : MIN_HEIGHT_IN
  const heightMax = unit === 'metric' ? MAX_HEIGHT_CM : MAX_HEIGHT_IN

  const handleUnitSwitch = (nextUnit: WhrUnitSystem) => {
    if (nextUnit === unit) return
    const convertOrFallback = (
      raw: string,
      fallbackMetric: number,
      fallbackImp: number,
      minVal: number,
      maxVal: number
    ) => {
      const n = Number(raw.trim())
      const val =
        Number.isFinite(n) && n > 0
          ? convertLengthValue(n, unit, nextUnit)
          : nextUnit === 'metric'
            ? fallbackMetric
            : fallbackImp
      return String(clamp(val, minVal, maxVal))
    }

    setUnit(nextUnit)
    setWaistInput(
      convertOrFallback(
        waistInput,
        82,
        32.3,
        nextUnit === 'metric' ? MIN_WAIST_CM : MIN_WAIST_IN,
        nextUnit === 'metric' ? MAX_WAIST_CM : MAX_WAIST_IN
      )
    )
    setHipInput(
      convertOrFallback(
        hipInput,
        96,
        37.8,
        nextUnit === 'metric' ? MIN_HIP_CM : MIN_HIP_IN,
        nextUnit === 'metric' ? MAX_HIP_CM : MAX_HIP_IN
      )
    )
    if (heightInput.trim() !== '') {
      setHeightInput(
        convertOrFallback(
          heightInput,
          175,
          68.9,
          nextUnit === 'metric' ? MIN_HEIGHT_CM : MIN_HEIGHT_IN,
          nextUnit === 'metric' ? MAX_HEIGHT_CM : MAX_HEIGHT_IN
        )
      )
    }
  }

  const applyPreset = (preset: WhrPreset) => {
    setUnit(preset.unit)
    setGender(preset.gender)
    setWaistInput(String(preset.waist))
    setHipInput(String(preset.hip))
    setHeightInput(preset.height !== null ? String(preset.height) : '')
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
  }

  const data = 'data' in result ? result.data : null
  const error = 'error' in result ? result.error : null

  const whrThresholds = WHR_THRESHOLDS[gender]
  const whrSegments = [
    {
      category: 'low' as WhrRiskCategory,
      from: WHR_GAUGE_MIN,
      to: whrThresholds.lowMax,
      rangeLabel: `< ${whrThresholds.lowMax.toFixed(2)}`,
    },
    {
      category: 'moderate' as WhrRiskCategory,
      from: whrThresholds.lowMax,
      to: whrThresholds.moderateMax,
      rangeLabel: `${whrThresholds.lowMax.toFixed(2)}–${(whrThresholds.moderateMax - 0.01).toFixed(2)}`,
    },
    {
      category: 'high' as WhrRiskCategory,
      from: whrThresholds.moderateMax,
      to: WHR_GAUGE_MAX,
      rangeLabel: `≥ ${whrThresholds.moderateMax.toFixed(2)}`,
    },
  ]

  const whtrSegments = [
    {
      category: 'lean' as WhtrCategory,
      from: WHTR_BAR_MIN,
      to: WHTR_THRESHOLDS.leanMax,
      rangeLabel: `< ${WHTR_THRESHOLDS.leanMax.toFixed(2)}`,
    },
    {
      category: 'healthy' as WhtrCategory,
      from: WHTR_THRESHOLDS.leanMax,
      to: WHTR_THRESHOLDS.healthyMax,
      rangeLabel: `${WHTR_THRESHOLDS.leanMax.toFixed(2)}–0.49`,
    },
    {
      category: 'increased' as WhtrCategory,
      from: WHTR_THRESHOLDS.healthyMax,
      to: WHTR_THRESHOLDS.increasedMax,
      rangeLabel: `${WHTR_THRESHOLDS.healthyMax.toFixed(2)}–0.59`,
    },
    {
      category: 'high' as WhtrCategory,
      from: WHTR_THRESHOLDS.increasedMax,
      to: WHTR_BAR_MAX,
      rangeLabel: `≥ ${WHTR_THRESHOLDS.increasedMax.toFixed(2)}`,
    },
  ]

  const activeWhrStyle = data ? WHR_STYLE[data.whrCategory] : WHR_STYLE.low
  const whrMarkerPct = data
    ? ratioToPercent(data.rawWhr, WHR_GAUGE_MIN, WHR_GAUGE_MAX)
    : 0
  const needleAngleDeg = 180 - (whrMarkerPct / 100) * 180
  const needleTip = polarToCartesian(150, 140, 88, needleAngleDeg)

  const copySummaryText = useMemo(() => {
    if (!data) return ''
    const d = data
    const genderText = d.gender === 'male' ? ui.maleBtn : ui.femaleBtn
    const whrDeltaText =
      d.whrDelta.status === 'below'
        ? ui.whrDeltaBelow(d.whrDelta.absDiff, d.whrDelta.threshold)
        : ui.whrDeltaAbove(d.whrDelta.absDiff, d.whrDelta.threshold)

    const lines = [
      ui.reportHeader,
      `${ui.genderLabel.split('（')[0].split(' (')[0]}: ${genderText}`,
      `${ui.waistLabel}: ${d.waistCm} cm (${d.waistIn} in) | ${ui.hipLabel}: ${d.hipCm} cm (${d.hipIn} in)`,
      `${ui.whrScoreTitle}: ${d.whr.toFixed(2)} (${ui.whrCategories[d.whrCategory]} · ${whrDeltaText})`,
    ]

    if (
      d.heightCm !== null &&
      d.heightIn !== null &&
      d.whtr !== null &&
      d.whtrCategory !== null &&
      d.whtrDelta !== null
    ) {
      const whtrDeltaText =
        d.whtrDelta.status === 'below'
          ? ui.whtrDeltaBelow(d.whtrDelta.absDiff)
          : ui.whtrDeltaAbove(d.whtrDelta.absDiff)
      lines.push(
        `${ui.heightLabel.split('（')[0].split(' (')[0]}: ${d.heightCm} cm (${d.heightIn} in)`
      )
      lines.push(
        `${ui.whtrSectionTitle}: ${d.whtr.toFixed(2)} (${ui.whtrCategories[d.whtrCategory]} · ${whtrDeltaText})`
      )
    }

    if (d.warnings.length > 0) {
      lines.push(...d.warnings.map(w => ui.warnings[w]))
    }

    lines.push(ui.disclaimerText)
    return lines.join('\n')
  }, [data, ui])

  const parsedWaistSlider = clamp(
    Number.isFinite(Number(waistInput)) ? Number(waistInput) : waistMin,
    waistMin,
    waistMax
  )
  const parsedHipSlider = clamp(
    Number.isFinite(Number(hipInput)) ? Number(hipInput) : hipMin,
    hipMin,
    hipMax
  )
  const parsedHeightSlider = clamp(
    heightInput.trim() !== '' && Number.isFinite(Number(heightInput))
      ? Number(heightInput)
      : unit === 'metric'
        ? 170
        : 67,
    heightMin,
    heightMax
  )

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
              text={copySummaryText}
              label={ui.copySummary}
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

            {/* Unit & Gender Toggles */}
            <div className="space-y-3">
              <div>
                <span className="label text-xs">{ui.unitLabel}</span>
                <div className="grid grid-cols-2 gap-2">
                  {(['metric', 'imperial'] as const).map(opt => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleUnitSwitch(opt)}
                      aria-pressed={unit === opt}
                      className={`py-2 px-3 rounded-lg text-xs sm:text-sm font-medium border transition-colors ${
                        unit === opt
                          ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                          : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800'
                      }`}
                    >
                      {opt === 'metric' ? ui.metricBtn : ui.imperialBtn}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="label text-xs">{ui.genderLabel}</span>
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
                      {opt === 'male' ? ui.maleBtn : ui.femaleBtn}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Waist: Number + Slider */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="whr-waist" className="label text-xs mb-0">
                  {ui.waistLabel} ({ui.lengthUnit})
                </label>
                <span className="text-[11px] text-gray-400 dark:text-gray-500 font-mono">
                  {waistMin}–{waistMax} {ui.lengthUnit}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <input
                  id="whr-waist"
                  type="number"
                  min={waistMin}
                  max={waistMax}
                  step={0.5}
                  value={waistInput}
                  onChange={e => setWaistInput(e.target.value)}
                  className={`input-field font-mono w-28 flex-shrink-0 ${
                    error === 'invalid_waist'
                      ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                      : ''
                  }`}
                />
                <input
                  type="range"
                  aria-label={`${ui.waistLabel} slider`}
                  min={waistMin}
                  max={waistMax}
                  step={0.5}
                  value={parsedWaistSlider}
                  onChange={e => setWaistInput(e.target.value)}
                  className="w-full accent-brand-600 cursor-pointer"
                />
              </div>
              {data && (
                <p className="text-[11px] text-gray-500 dark:text-gray-400 font-mono">
                  {unit === 'metric' ? `≈ ${data.waistIn} in` : `≈ ${data.waistCm} cm`}
                </p>
              )}
            </div>

            {/* Hip: Number + Slider */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="whr-hip" className="label text-xs mb-0">
                  {ui.hipLabel} ({ui.lengthUnit})
                </label>
                <span className="text-[11px] text-gray-400 dark:text-gray-500 font-mono">
                  {hipMin}–{hipMax} {ui.lengthUnit}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <input
                  id="whr-hip"
                  type="number"
                  min={hipMin}
                  max={hipMax}
                  step={0.5}
                  value={hipInput}
                  onChange={e => setHipInput(e.target.value)}
                  className={`input-field font-mono w-28 flex-shrink-0 ${
                    error === 'invalid_hip'
                      ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                      : ''
                  }`}
                />
                <input
                  type="range"
                  aria-label={`${ui.hipLabel} slider`}
                  min={hipMin}
                  max={hipMax}
                  step={0.5}
                  value={parsedHipSlider}
                  onChange={e => setHipInput(e.target.value)}
                  className="w-full accent-brand-600 cursor-pointer"
                />
              </div>
              {data && (
                <p className="text-[11px] text-gray-500 dark:text-gray-400 font-mono">
                  {unit === 'metric' ? `≈ ${data.hipIn} in` : `≈ ${data.hipCm} cm`}
                </p>
              )}
            </div>

            {/* Optional Height: Number + Slider + Clear */}
            <div className="space-y-1.5 pt-2 border-t border-gray-100 dark:border-gray-800">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <label htmlFor="whr-height" className="label text-xs mb-0">
                    {ui.heightLabel} ({ui.lengthUnit})
                  </label>
                  <span className="px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-[10px] font-medium text-gray-500 dark:text-gray-400">
                    {ui.heightOptionalBadge}
                  </span>
                </div>
                {heightInput.trim() !== '' && (
                  <button
                    type="button"
                    onClick={() => setHeightInput('')}
                    className="inline-flex items-center gap-0.5 text-[11px] text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
                  >
                    <X className="w-3 h-3" />
                    <span>{ui.clearHeight}</span>
                  </button>
                )}
              </div>
              <div className="flex items-center gap-3">
                <input
                  id="whr-height"
                  type="number"
                  min={heightMin}
                  max={heightMax}
                  step={0.5}
                  placeholder={ui.heightPlaceholder}
                  value={heightInput}
                  onChange={e => setHeightInput(e.target.value)}
                  className={`input-field font-mono w-32 flex-shrink-0 ${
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
                  step={0.5}
                  value={parsedHeightSlider}
                  onChange={e => setHeightInput(e.target.value)}
                  className={`w-full accent-brand-600 cursor-pointer ${
                    heightInput.trim() === '' ? 'opacity-50' : ''
                  }`}
                />
              </div>
              {data && data.heightCm !== null && data.heightIn !== null && (
                <p className="text-[11px] text-gray-500 dark:text-gray-400 font-mono">
                  {unit === 'metric' ? `≈ ${data.heightIn} in` : `≈ ${data.heightCm} cm`}
                </p>
              )}
            </div>

            {/* Measurement Guide */}
            <div className="p-3.5 rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 text-xs text-gray-600 dark:text-gray-400 space-y-1.5">
              <div className="font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-brand-500" />
                <span>{ui.measureGuideTitle}</span>
              </div>
              <ul className="space-y-1 list-disc pl-4 leading-relaxed">
                {ui.measureGuidePoints.map((pt, idx) => (
                  <li key={idx}>{pt}</li>
                ))}
              </ul>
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

          {/* Right Column: WHR Big Result + Gauge + Color Bar + WHtR */}
          <div className="lg:col-span-7 flex flex-col gap-5">
            {/* WHR Primary Card */}
            <div className="card p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-brand-500" />
                  <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                    {ui.whrScoreTitle}
                  </h2>
                </div>
                <span className="text-xs px-2.5 py-1 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 font-medium">
                  {gender === 'male' ? ui.maleBtn : ui.femaleBtn} · WHO &lt;{' '}
                  {whrThresholds.lowMax.toFixed(2)}
                </span>
              </div>

              {data ? (
                <>
                  {/* Non-blocking anomaly warnings */}
                  {data.warnings.length > 0 && (
                    <div className="space-y-2">
                      {data.warnings.map(warn => (
                        <div
                          key={warn}
                          role="status"
                          className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300"
                        >
                          <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                          <span>{ui.warnings[warn]}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                    <div className="space-y-2.5">
                      <div className="flex items-baseline gap-2.5">
                        <span
                          className={`text-5xl sm:text-6xl font-black font-mono tracking-tight ${activeWhrStyle.text}`}
                        >
                          {data.whr.toFixed(2)}
                        </span>
                        <span className="text-xs font-mono text-gray-400 dark:text-gray-500">
                          ({data.whr3.toFixed(3)})
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${activeWhrStyle.bg} ${activeWhrStyle.text} ${activeWhrStyle.border}`}
                        >
                          {ui.whrCategories[data.whrCategory]}
                        </span>
                        <span className="text-xs font-mono text-gray-600 dark:text-gray-400">
                          {data.whrDelta.status === 'below'
                            ? ui.whrDeltaBelow(data.whrDelta.absDiff, data.whrDelta.threshold)
                            : ui.whrDeltaAbove(data.whrDelta.absDiff, data.whrDelta.threshold)}
                        </span>
                      </div>

                      <div className="text-xs text-gray-500 dark:text-gray-400 pt-1 space-y-1">
                        <div className="font-mono text-[11px]">
                          {ui.whrFormula} = {unit === 'metric' ? data.waistCm : data.waistIn} ÷{' '}
                          {unit === 'metric' ? data.hipCm : data.hipIn}
                        </div>
                        <div className="text-[11px] text-gray-600 dark:text-gray-400">
                          {ui.targetWaistWhr(
                            unit === 'metric'
                              ? `${data.targetMaxWaistForWhrCm} cm`
                              : `${data.targetMaxWaistForWhrIn} in`,
                            data.whrThresholds.lowMax
                          )}
                        </div>
                      </div>
                    </div>

                    {/* SVG Semi-Circular Gauge */}
                    <div className="flex flex-col items-center">
                      <svg
                        viewBox="0 0 300 165"
                        className="w-full max-w-[280px] overflow-visible"
                        role="img"
                        aria-label={`WHR gauge ${data.whr.toFixed(2)}`}
                      >
                        {whrSegments.map(seg => (
                          <path
                            key={seg.category}
                            d={describeArc(150, 140, 108, seg.from, seg.to)}
                            fill="none"
                            stroke={WHR_STYLE[seg.category].hex}
                            strokeWidth="20"
                            strokeLinecap="butt"
                            opacity="0.9"
                          />
                        ))}

                        {[whrThresholds.lowMax, whrThresholds.moderateMax].map(val => {
                          const pct =
                            ratioToPercent(val, WHR_GAUGE_MIN, WHR_GAUGE_MAX) / 100
                          const ang = 180 - pct * 180
                          const inner = polarToCartesian(150, 140, 93, ang)
                          const outer = polarToCartesian(150, 140, 123, ang)
                          const labelPos = polarToCartesian(150, 140, 136, ang)
                          return (
                            <g key={val}>
                              <line
                                x1={inner.x}
                                y1={inner.y}
                                x2={outer.x}
                                y2={outer.y}
                                stroke="currentColor"
                                strokeWidth="2"
                                className="text-white dark:text-gray-900"
                              />
                              <text
                                x={labelPos.x}
                                y={labelPos.y}
                                textAnchor="middle"
                                dominantBaseline="middle"
                                className="fill-gray-500 dark:fill-gray-400 text-[10px] font-mono font-semibold"
                              >
                                {val.toFixed(2)}
                              </text>
                            </g>
                          )
                        })}

                        {/* Needle */}
                        <line
                          x1="150"
                          y1="140"
                          x2={needleTip.x}
                          y2={needleTip.y}
                          stroke={activeWhrStyle.hex}
                          strokeWidth="4"
                          strokeLinecap="round"
                        />
                        <circle cx="150" cy="140" r="8" fill={activeWhrStyle.hex} />
                        <circle
                          cx="150"
                          cy="140"
                          r="3.5"
                          className="fill-white dark:fill-gray-900"
                        />

                        <text
                          x="38"
                          y="156"
                          textAnchor="middle"
                          className="fill-gray-400 text-[10px] font-mono"
                        >
                          {WHR_GAUGE_MIN.toFixed(1)}
                        </text>
                        <text
                          x="262"
                          y="156"
                          textAnchor="middle"
                          className="fill-gray-400 text-[10px] font-mono"
                        >
                          {WHR_GAUGE_MAX.toFixed(1)}+
                        </text>
                      </svg>
                    </div>
                  </div>

                  {/* Horizontal Segmented Color Bar */}
                  <div className="space-y-2 pt-1">
                    <div className="relative pt-5 pb-1">
                      <div
                        className="absolute top-0 -translate-x-1/2 flex flex-col items-center transition-all duration-200"
                        style={{ left: `${whrMarkerPct}%` }}
                      >
                        <span
                          className={`px-1.5 py-0.5 rounded text-[11px] font-mono font-bold text-white shadow-sm ${activeWhrStyle.bar}`}
                        >
                          {data.whr.toFixed(2)}
                        </span>
                        <span
                          className="w-0 h-0 border-l-[4px] border-r-[4px] border-t-[5px] border-l-transparent border-r-transparent"
                          style={{ borderTopColor: activeWhrStyle.hex }}
                        />
                      </div>

                      <div className="h-3.5 w-full rounded-full overflow-hidden flex bg-gray-100 dark:bg-gray-800">
                        {whrSegments.map(seg => {
                          const widthPct =
                            ((seg.to - seg.from) / (WHR_GAUGE_MAX - WHR_GAUGE_MIN)) *
                            100
                          return (
                            <div
                              key={seg.category}
                              style={{
                                width: `${widthPct}%`,
                                backgroundColor: WHR_STYLE[seg.category].hex,
                              }}
                              title={`${ui.whrCategories[seg.category]}: ${seg.rangeLabel}`}
                            />
                          )
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-[11px]">
                      {whrSegments.map(seg => (
                        <div
                          key={seg.category}
                          className="flex items-center gap-1.5 text-gray-600 dark:text-gray-400"
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-sm flex-shrink-0"
                            style={{ backgroundColor: WHR_STYLE[seg.category].hex }}
                          />
                          <span className="truncate font-medium">
                            {ui.whrCategories[seg.category]}
                          </span>
                          <span className="font-mono text-gray-400 dark:text-gray-500">
                            {seg.rangeLabel}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <div className="py-12 text-center text-sm text-gray-500 dark:text-gray-400">
                  {error ? ui.errors[error] : ''}
                </div>
              )}
            </div>

            {/* WHtR Secondary Card (shown whenever inputs are valid; shows empty prompt if height omitted) */}
            {data && (
              <div className="card p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Scale className="w-4 h-4 text-brand-500" />
                    <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                      {ui.whtrSectionTitle}
                    </h2>
                  </div>
                  <span className="text-xs px-2.5 py-1 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 font-medium">
                    WHtR &lt; {WHTR_HEALTHY_THRESHOLD.toFixed(2)}
                  </span>
                </div>

                {data.whtr !== null &&
                data.whtr3 !== null &&
                data.rawWhtr !== null &&
                data.whtrCategory !== null &&
                data.whtrDelta !== null ? (
                  <>
                    <div className="flex flex-wrap items-baseline justify-between gap-3">
                      <div className="flex items-baseline gap-2.5">
                        <span
                          className={`text-4xl sm:text-5xl font-black font-mono tracking-tight ${
                            WHTR_STYLE[data.whtrCategory].text
                          }`}
                        >
                          {data.whtr.toFixed(2)}
                        </span>
                        <span className="text-xs font-mono text-gray-400 dark:text-gray-500">
                          ({data.whtr3.toFixed(3)})
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${
                            WHTR_STYLE[data.whtrCategory].bg
                          } ${WHTR_STYLE[data.whtrCategory].text} ${
                            WHTR_STYLE[data.whtrCategory].border
                          }`}
                        >
                          {ui.whtrCategories[data.whtrCategory]}
                        </span>
                        <span className="text-xs font-mono text-gray-600 dark:text-gray-400">
                          {data.whtrDelta.status === 'below'
                            ? ui.whtrDeltaBelow(data.whtrDelta.absDiff)
                            : ui.whtrDeltaAbove(data.whtrDelta.absDiff)}
                        </span>
                      </div>
                    </div>

                    <div className="text-xs text-gray-500 dark:text-gray-400 space-y-1">
                      <div className="font-mono text-[11px]">
                        {ui.whtrFormula} = {unit === 'metric' ? data.waistCm : data.waistIn} ÷{' '}
                        {unit === 'metric' ? data.heightCm : data.heightIn}
                      </div>
                      {data.targetMaxWaistForWhtrCm !== null &&
                        data.targetMaxWaistForWhtrIn !== null && (
                          <div className="text-[11px] text-gray-600 dark:text-gray-400">
                            {ui.targetWaistWhtr(
                              unit === 'metric'
                                ? `${data.targetMaxWaistForWhtrCm} cm`
                                : `${data.targetMaxWaistForWhtrIn} in`
                            )}
                          </div>
                        )}
                    </div>

                    {/* WHtR Horizontal Color Bar */}
                    <div className="space-y-2 pt-1">
                      <div className="relative pt-5 pb-1">
                        <div
                          className="absolute top-0 -translate-x-1/2 flex flex-col items-center transition-all duration-200"
                          style={{
                            left: `${ratioToPercent(
                              data.rawWhtr,
                              WHTR_BAR_MIN,
                              WHTR_BAR_MAX
                            )}%`,
                          }}
                        >
                          <span
                            className={`px-1.5 py-0.5 rounded text-[11px] font-mono font-bold text-white shadow-sm ${
                              WHTR_STYLE[data.whtrCategory].bar
                            }`}
                          >
                            {data.whtr.toFixed(2)}
                          </span>
                          <span
                            className="w-0 h-0 border-l-[4px] border-r-[4px] border-t-[5px] border-l-transparent border-r-transparent"
                            style={{
                              borderTopColor: WHTR_STYLE[data.whtrCategory].hex,
                            }}
                          />
                        </div>

                        <div className="h-3 w-full rounded-full overflow-hidden flex bg-gray-100 dark:bg-gray-800">
                          {whtrSegments.map(seg => {
                            const widthPct =
                              ((seg.to - seg.from) / (WHTR_BAR_MAX - WHTR_BAR_MIN)) *
                              100
                            return (
                              <div
                                key={seg.category}
                                style={{
                                  width: `${widthPct}%`,
                                  backgroundColor: WHTR_STYLE[seg.category].hex,
                                }}
                                title={`${ui.whtrCategories[seg.category]}: ${seg.rangeLabel}`}
                              />
                            )
                          })}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                        {whtrSegments.map(seg => (
                          <div
                            key={seg.category}
                            className="flex items-center gap-1.5 text-gray-600 dark:text-gray-400"
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-sm flex-shrink-0"
                              style={{ backgroundColor: WHTR_STYLE[seg.category].hex }}
                            />
                            <span className="truncate font-medium">
                              {ui.whtrCategories[seg.category]}
                            </span>
                            <span className="font-mono text-gray-400 dark:text-gray-500">
                              {seg.rangeLabel}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-dashed border-gray-200 dark:border-gray-700 space-y-1">
                    <div className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                      {ui.whtrEmptyTitle}
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                      {ui.whtrEmptyDesc}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Bottom Reference Tables & Source/Disclaimer */}
        {data && (
          <div className="card p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-emerald-500" />
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {ui.standardsTitle}
              </h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* WHR Table */}
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                  {ui.whrTableTitle} ({gender === 'male' ? ui.maleBtn : ui.femaleBtn})
                </h3>
                <div className="overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700">
                  <table className="w-full text-xs">
                    <thead className="bg-gray-50 dark:bg-gray-800/80 text-gray-600 dark:text-gray-300">
                      <tr>
                        <th className="py-2.5 px-3 text-left font-semibold">
                          {ui.tableHeaders.tier}
                        </th>
                        <th className="py-2.5 px-3 text-left font-semibold">
                          {ui.tableHeaders.range}
                        </th>
                        <th className="py-2.5 px-3 text-right font-semibold">
                          {ui.tableHeaders.status}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                      {whrSegments.map(seg => {
                        const isCurrent = data.whrCategory === seg.category
                        const style = WHR_STYLE[seg.category]
                        return (
                          <tr
                            key={seg.category}
                            className={
                              isCurrent
                                ? `${style.bg} font-semibold`
                                : 'bg-white dark:bg-gray-900'
                            }
                          >
                            <td className="py-2.5 px-3 flex items-center gap-2">
                              <span
                                className="w-2.5 h-2.5 rounded-sm flex-shrink-0"
                                style={{ backgroundColor: style.hex }}
                              />
                              <span
                                className={
                                  isCurrent
                                    ? style.text
                                    : 'text-gray-700 dark:text-gray-300'
                                }
                              >
                                {ui.whrCategories[seg.category]}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 font-mono text-gray-600 dark:text-gray-400">
                              {seg.rangeLabel}
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              {isCurrent && (
                                <span
                                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${style.bg} ${style.text} ${style.border}`}
                                >
                                  {ui.currentBadge}
                                </span>
                              )}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* WHtR Table */}
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                  {ui.whtrTableTitle}
                </h3>
                <div className="overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700">
                  <table className="w-full text-xs">
                    <thead className="bg-gray-50 dark:bg-gray-800/80 text-gray-600 dark:text-gray-300">
                      <tr>
                        <th className="py-2.5 px-3 text-left font-semibold">
                          {ui.tableHeaders.tier}
                        </th>
                        <th className="py-2.5 px-3 text-left font-semibold">
                          {ui.tableHeaders.range}
                        </th>
                        <th className="py-2.5 px-3 text-right font-semibold">
                          {ui.tableHeaders.status}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                      {whtrSegments.map(seg => {
                        const isCurrent = data.whtrCategory === seg.category
                        const style = WHTR_STYLE[seg.category]
                        return (
                          <tr
                            key={seg.category}
                            className={
                              isCurrent
                                ? `${style.bg} font-semibold`
                                : 'bg-white dark:bg-gray-900'
                            }
                          >
                            <td className="py-2.5 px-3 flex items-center gap-2">
                              <span
                                className="w-2.5 h-2.5 rounded-sm flex-shrink-0"
                                style={{ backgroundColor: style.hex }}
                              />
                              <span
                                className={
                                  isCurrent
                                    ? style.text
                                    : 'text-gray-700 dark:text-gray-300'
                                }
                              >
                                {ui.whtrCategories[seg.category]}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 font-mono text-gray-600 dark:text-gray-400">
                              {seg.rangeLabel}
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              {isCurrent && (
                                <span
                                  className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${style.bg} ${style.text} ${style.border}`}
                                >
                                  {ui.currentBadge}
                                </span>
                              )}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Related Tools, Source & Disclaimer */}
            <div className="pt-3 border-t border-gray-100 dark:border-gray-800 space-y-2">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                <span className="text-gray-500 dark:text-gray-400 font-medium">
                  {ui.relatedToolsLabel}:
                </span>
                <Link
                  to="/misc/bmi-calculator"
                  className="text-brand-600 dark:text-brand-400 hover:underline font-medium"
                >
                  {ui.bmiToolLink}
                </Link>
                <Link
                  to="/misc/body-fat-calculator"
                  className="text-brand-600 dark:text-brand-400 hover:underline font-medium"
                >
                  {ui.bodyFatToolLink}
                </Link>
                <Link
                  to="/misc/ideal-weight-calculator"
                  className="text-brand-600 dark:text-brand-400 hover:underline font-medium"
                >
                  {ui.idealWeightToolLink}
                </Link>
              </div>
              <p className="text-[11px] leading-relaxed text-gray-500 dark:text-gray-400">
                {ui.sourceNote}
              </p>
              <p className="text-[11px] leading-relaxed text-gray-400 dark:text-gray-500">
                {ui.disclaimerText}
              </p>
            </div>
          </div>
        )}
      </div>
    </ToolPage>
  )
}
