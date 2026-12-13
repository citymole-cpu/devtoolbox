import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  MAX_DECIMAL_ACUITY,
  MAX_LOGMAR,
  MAX_MYOPIA_DEGREES,
  MAX_MYOPIA_DIOPTER,
  MIN_DECIMAL_ACUITY,
  MIN_LOGMAR,
  MIN_MYOPIA_DEGREES,
  MIN_MYOPIA_DIOPTER,
  VISION_REFERENCE_TABLE,
  convertBilateralVision,
  formatResultForUnit,
  type EyeConversionResult,
  type EyeVisionResult,
  type VisionErrorCode,
  type VisionInputUnit,
  type VisionLevel,
} from '../../lib/visionConverter'
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeftRight,
  Copy,
  Eye,
  Info,
  RotateCcw,
  Table2,
} from 'lucide-react'

interface VisionPreset {
  id: 'standard' | 'mild' | 'moderate' | 'high' | 'anisometropia' | 'super'
  odUnit: VisionInputUnit
  odValue: string
  osUnit: VisionInputUnit
  osValue: string
}

const VISION_PRESETS: readonly VisionPreset[] = [
  { id: 'standard', odUnit: 'decimal', odValue: '1.0', osUnit: 'decimal', osValue: '1.0' },
  { id: 'mild', odUnit: 'decimal', odValue: '0.6', osUnit: 'decimal', osValue: '0.5' },
  { id: 'moderate', odUnit: 'snellen20', odValue: '20/63', osUnit: 'snellen20', osValue: '20/80' },
  { id: 'high', odUnit: 'decimal', odValue: '0.1', osUnit: 'decimal', osValue: '0.1' },
  { id: 'anisometropia', odUnit: 'decimal', odValue: '1.0', osUnit: 'decimal', osValue: '0.2' },
  { id: 'super', odUnit: 'snellen6', odValue: '6/4', osUnit: 'snellen6', osValue: '6/4' },
] as const

const DEFAULT_PRESET = VISION_PRESETS[0]

const UNIT_OPTIONS: readonly VisionInputUnit[] = [
  'decimal',
  'snellen20',
  'snellen6',
  'logmar',
  'degrees',
  'diopter',
]

function formatDiopter(d: number): string {
  if (Math.abs(d) < 1e-9) return '0.00 D'
  return `${d.toFixed(2)} D`
}

export default function VisionConverter() {
  const { language } = useI18n()

  const [odUnit, setOdUnit] = useState<VisionInputUnit>(DEFAULT_PRESET.odUnit)
  const [odValue, setOdValue] = useState<string>(DEFAULT_PRESET.odValue)
  const [osUnit, setOsUnit] = useState<VisionInputUnit>(DEFAULT_PRESET.osUnit)
  const [osValue, setOsValue] = useState<string>(DEFAULT_PRESET.osValue)

  const bilateral = useMemo(
    () =>
      convertBilateralVision(
        { unit: odUnit, value: odValue },
        { unit: osUnit, value: osValue }
      ),
    [odUnit, odValue, osUnit, osValue]
  )

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        presetsLabel: 'Presets',
        presetNames: {
          standard: 'Standard (1.0 / 20/20)',
          mild: 'Mild Myopia (0.6 / 0.5)',
          moderate: 'Moderate (20/63 / 20/80)',
          high: 'High Myopia (0.1 / 0.1)',
          anisometropia: 'Anisometropia (1.0 / 0.2)',
          super: 'Sharp Vision (6/4)',
        },
        resetBtn: 'Reset',
        copySummary: 'Copy Report',
        disclaimerTitle: 'Empirical Approximation Notice',
        disclaimerText:
          'Myopia diopter/degree estimates are empirical averages for reference only and CANNOT replace clinical optometry or cycloplegic refraction. Astigmatism, hyperopia, accommodation, pupil size, and ocular health strongly affect uncorrected visual acuity.',
        rightEyeTitle: 'Right Eye (OD)',
        leftEyeTitle: 'Left Eye (OS)',
        syncFromOd: 'Copy OD to OS',
        unitLabel: 'Input Format',
        valueLabel: 'Input Value',
        unitLabels: {
          decimal: 'Decimal',
          snellen20: 'Snellen (20 ft)',
          snellen6: 'Snellen (6 m)',
          logmar: 'logMAR',
          degrees: 'Myopia (°)',
          diopter: 'Diopter (D)',
        } as Record<VisionInputUnit, string>,
        unitPlaceholders: {
          decimal: 'e.g. 1.0 or 0.5',
          snellen20: 'e.g. 20/20 or 40',
          snellen6: 'e.g. 6/6 or 12',
          logmar: 'e.g. 0.00 or 0.30',
          degrees: 'e.g. 150',
          diopter: 'e.g. -1.50',
        } as Record<VisionInputUnit, string>,
        unitHints: {
          decimal: `Range: ${MIN_DECIMAL_ACUITY}–${MAX_DECIMAL_ACUITY}`,
          snellen20: 'Enter fraction (20/40) or denominator (40)',
          snellen6: 'Enter fraction (6/12) or denominator (12)',
          logmar: `Range: ${MIN_LOGMAR} to ${MAX_LOGMAR}`,
          degrees: `Myopia degrees: ${MIN_MYOPIA_DEGREES}–${MAX_MYOPIA_DEGREES}`,
          diopter: `Myopia D: ${MIN_MYOPIA_DIOPTER.toFixed(2)} to ${MAX_MYOPIA_DIOPTER.toFixed(2)}`,
        } as Record<VisionInputUnit, string>,
        levels: {
          excellent: 'Sharp / Above Normal',
          normal: 'Normal Vision',
          mild_loss: 'Mild Reduction',
          moderate_loss: 'Moderate Reduction',
          severe_loss: 'Marked Reduction',
        } as Record<VisionLevel, string>,
        metricDecimal: 'Decimal Acuity',
        metricSnellen20: 'Snellen (20 ft)',
        metricSnellen6: 'Snellen (6 m)',
        metricLogmar: 'logMAR',
        metricFivePoint: '5-Point Scale',
        metricMyopiaApprox: 'Approx. Myopia (Empirical)',
        emmetropiaNote: '≥ 1.0 (Emmetropia / No myopia estimate)',
        approxRangePrefix: 'Typical range',
        bilateralTitle: 'Bilateral Comparison (OD vs OS)',
        betterEyeLabel: 'Better Eye',
        betterOd: 'Right Eye (OD)',
        betterOs: 'Left Eye (OS)',
        betterEqual: 'Equal Acuity',
        logMarDiffLabel: 'logMAR Difference',
        diopterDiffLabel: 'Est. Refractive Difference',
        anisometropiaWarn:
          'Estimated inter-eye difference ≥ 2.50 D (250°), suggesting possible anisometropia. Please schedule a professional eye exam.',
        anisometropiaOk: 'Inter-eye difference is within the typical symmetric range (< 2.50 D).',
        tableTitle: 'Visual Acuity & Approximate Myopia Reference Table',
        tableSub:
          'Click any row to apply its value to both eyes. Myopia values are empirical approximations only.',
        colDecimal: 'Decimal',
        colFivePoint: '5-Point',
        colSnellen20: 'Snellen (20 ft)',
        colSnellen6: 'Snellen (6 m)',
        colLogmar: 'logMAR',
        colDiopter: 'Approx. Diopter',
        colDegrees: 'Approx. Degrees',
        colLevel: 'Acuity Tier',
        badgeOd: 'OD',
        badgeOs: 'OS',
        reportHeader: 'DevToolBox Visual Acuity Conversion Report',
        reportOd: 'Right Eye (OD)',
        reportOs: 'Left Eye (OS)',
        reportDiff: 'Bilateral Difference',
        reportDisclaimer:
          'Note: Myopia degree/diopter values are empirical approximations only and cannot replace professional optometry.',
        errors: {
          empty_input: 'Please enter a vision value.',
          invalid_unit: 'Unsupported vision unit selected.',
          invalid_number: 'Please enter a valid number.',
          invalid_snellen_format: 'Invalid Snellen format. Use e.g. 20/40 or 6/12.',
          snellen_non_positive: 'Snellen numerator and denominator must be greater than 0.',
          decimal_out_of_range: `Decimal acuity must be between ${MIN_DECIMAL_ACUITY} and ${MAX_DECIMAL_ACUITY}.`,
          snellen_out_of_range: `Equivalent decimal acuity must be between ${MIN_DECIMAL_ACUITY} and ${MAX_DECIMAL_ACUITY}.`,
          logmar_out_of_range: `logMAR must be between ${MIN_LOGMAR} and ${MAX_LOGMAR}.`,
          diopter_positive_not_supported:
            'Positive diopters (+D, hyperopia) cannot be converted on the myopia curve. Enter 0 or a negative value (e.g. -1.50).',
          diopter_out_of_range: `Myopia diopter must be between ${MIN_MYOPIA_DIOPTER.toFixed(2)} and ${MAX_MYOPIA_DIOPTER.toFixed(2)} D.`,
          degrees_negative_not_supported:
            'Myopia degrees must be non-negative (e.g. 150 for -1.50 D).',
          degrees_out_of_range: `Myopia degrees must be between ${MIN_MYOPIA_DEGREES} and ${MAX_MYOPIA_DEGREES}.`,
        } as Record<VisionErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        presetsLabel: 'プリセット',
        presetNames: {
          standard: '標準 (1.0 / 20/20)',
          mild: '軽度近視 (0.6 / 0.5)',
          moderate: '中等度 (20/63 / 20/80)',
          high: '強度近視 (0.1 / 0.1)',
          anisometropia: '不同視目安 (1.0 / 0.2)',
          super: '良好視力 (6/4)',
        },
        resetBtn: 'リセット',
        copySummary: '結果をコピー',
        disclaimerTitle: '経験的概算に関するご注意',
        disclaimerText:
          '近視度数・ディオプター（D）は統計的経験式による概算目安であり、眼科・眼鏡店での正確な検眼や処方に代わるものではありません。乱視・遠視・調節力・瞳孔径などにより裸眼視力と度数は大きく異なります。',
        rightEyeTitle: '右眼 (OD)',
        leftEyeTitle: '左眼 (OS)',
        syncFromOd: '右眼と同じ値にする',
        unitLabel: '入力形式',
        valueLabel: '入力値',
        unitLabels: {
          decimal: '小数視力',
          snellen20: 'Snellen (20 ft)',
          snellen6: 'Snellen (6 m)',
          logmar: 'logMAR',
          degrees: '近視度数 (°)',
          diopter: 'ディオプター (D)',
        } as Record<VisionInputUnit, string>,
        unitPlaceholders: {
          decimal: '例: 1.0 または 0.5',
          snellen20: '例: 20/20 または 40',
          snellen6: '例: 6/6 または 12',
          logmar: '例: 0.00 または 0.30',
          degrees: '例: 150',
          diopter: '例: -1.50',
        } as Record<VisionInputUnit, string>,
        unitHints: {
          decimal: `範囲: ${MIN_DECIMAL_ACUITY}〜${MAX_DECIMAL_ACUITY}`,
          snellen20: '分数 (20/40) または分母 (40) を入力',
          snellen6: '分数 (6/12) または分母 (12) を入力',
          logmar: `範囲: ${MIN_LOGMAR} 〜 ${MAX_LOGMAR}`,
          degrees: `近視度数: ${MIN_MYOPIA_DEGREES}〜${MAX_MYOPIA_DEGREES}`,
          diopter: `近視 D: ${MIN_MYOPIA_DIOPTER.toFixed(2)} 〜 ${MAX_MYOPIA_DIOPTER.toFixed(2)}`,
        } as Record<VisionInputUnit, string>,
        levels: {
          excellent: '非常に良好',
          normal: '正常視力',
          mild_loss: '軽度低下',
          moderate_loss: '中等度低下',
          severe_loss: '高度低下',
        } as Record<VisionLevel, string>,
        metricDecimal: '小数視力',
        metricSnellen20: 'Snellen (20 ft)',
        metricSnellen6: 'Snellen (6 m)',
        metricLogmar: 'logMAR',
        metricFivePoint: '5分法表記',
        metricMyopiaApprox: '近視度数目安（経験値）',
        emmetropiaNote: '1.0 以上（正視相当・近視目安 0）',
        approxRangePrefix: '目安範囲',
        bilateralTitle: '左右眼の比較 (OD vs OS)',
        betterEyeLabel: '良好な眼',
        betterOd: '右眼 (OD)',
        betterOs: '左眼 (OS)',
        betterEqual: '左右同程度',
        logMarDiffLabel: 'logMAR 差',
        diopterDiffLabel: '推定度数差',
        anisometropiaWarn:
          '左右の推定度数差が 2.50 D（250°）以上あり、不同視の可能性があります。専門の眼科検査をおすすめします。',
        anisometropiaOk: '左右差は一般的な範囲内（2.50 D 未満）です。',
        tableTitle: '視力表記・近視度数 概算対照表',
        tableSub:
          '行をクリックすると左右両眼に入力できます。近視度数は経験的な参考値です。',
        colDecimal: '小数視力',
        colFivePoint: '5分法',
        colSnellen20: 'Snellen (20 ft)',
        colSnellen6: 'Snellen (6 m)',
        colLogmar: 'logMAR',
        colDiopter: '目安 D',
        colDegrees: '目安度数',
        colLevel: '視力区分',
        badgeOd: '右眼',
        badgeOs: '左眼',
        reportHeader: 'DevToolBox 視力換算レポート',
        reportOd: '右眼 (OD)',
        reportOs: '左眼 (OS)',
        reportDiff: '左右差',
        reportDisclaimer:
          '注：近視度数の換算値は経験的概算であり、専門的な検眼の代わりにはなりません。',
        errors: {
          empty_input: '視力の値を入力してください。',
          invalid_unit: '未対応の単位が選択されています。',
          invalid_number: '有効な数値を入力してください。',
          invalid_snellen_format: 'Snellen 形式が無効です（例: 20/40、6/12）。',
          snellen_non_positive: 'Snellen の分子と分母は 0 より大きい値にしてください。',
          decimal_out_of_range: `小数視力は ${MIN_DECIMAL_ACUITY}〜${MAX_DECIMAL_ACUITY} の範囲で入力してください。`,
          snellen_out_of_range: `換算後の小数視力が ${MIN_DECIMAL_ACUITY}〜${MAX_DECIMAL_ACUITY} の範囲外です。`,
          logmar_out_of_range: `logMAR は ${MIN_LOGMAR}〜${MAX_LOGMAR} の範囲で入力してください。`,
          diopter_positive_not_supported:
            'プラス度数（遠視 +D）は近視経験式で換算できません。0 またはマイナス値（例: -1.50）を入力してください。',
          diopter_out_of_range: `近視ディオプターは ${MIN_MYOPIA_DIOPTER.toFixed(2)}〜${MAX_MYOPIA_DIOPTER.toFixed(2)} D の範囲で入力してください。`,
          degrees_negative_not_supported:
            '近視度数は 0 以上の数値で入力してください（例: -1.50 D なら 150）。',
          degrees_out_of_range: `近視度数は ${MIN_MYOPIA_DEGREES}〜${MAX_MYOPIA_DEGREES} の範囲で入力してください。`,
        } as Record<VisionErrorCode, string>,
      }
    }

    // zh-CN
    return {
      presetsLabel: '快捷预设',
      presetNames: {
        standard: '标准视力 (1.0 / 20/20)',
        mild: '轻度近视 (0.6 / 0.5)',
        moderate: '中度近视 (20/63 / 20/80)',
        high: '高度近视 (0.1 / 0.1)',
        anisometropia: '屈光参差 (1.0 / 0.2)',
        super: '优良视力 (6/4)',
      },
      resetBtn: '重置',
      copySummary: '复制报告',
      disclaimerTitle: '度数换算说明（不可替代验光）',
      disclaimerText:
        '近视度数与屈光度（D）换算基于常见临床经验公式（仅作近似参考），不能替代专业医学验光。散光、远视、调节力、瞳孔大小及眼底状况都会导致裸眼视力与实际验光度数存在明显差异。',
      rightEyeTitle: '右眼 (OD)',
      leftEyeTitle: '左眼 (OS)',
      syncFromOd: '同步右眼',
      unitLabel: '输入制式',
      valueLabel: '输入数值',
      unitLabels: {
        decimal: '小数视力',
        snellen20: 'Snellen (20 ft)',
        snellen6: 'Snellen (6 m)',
        logmar: 'logMAR',
        degrees: '近视度数 (度)',
        diopter: '屈光度 (D)',
      } as Record<VisionInputUnit, string>,
      unitPlaceholders: {
        decimal: '如 1.0 或 0.5',
        snellen20: '如 20/20 或 40',
        snellen6: '如 6/6 或 12',
        logmar: '如 0.00 或 0.30',
        degrees: '如 150',
        diopter: '如 -1.50',
      } as Record<VisionInputUnit, string>,
      unitHints: {
        decimal: `有效范围：${MIN_DECIMAL_ACUITY}–${MAX_DECIMAL_ACUITY}`,
        snellen20: '支持分数（如 20/40）或仅输分母（如 40）',
        snellen6: '支持分数（如 6/12）或仅输分母（如 12）',
        logmar: `有效范围：${MIN_LOGMAR} 至 ${MAX_LOGMAR}`,
        degrees: `近视度数：${MIN_MYOPIA_DEGREES}–${MAX_MYOPIA_DEGREES} 度`,
        diopter: `近视屈光度：${MIN_MYOPIA_DIOPTER.toFixed(2)} 至 ${MAX_MYOPIA_DIOPTER.toFixed(2)} D`,
      } as Record<VisionInputUnit, string>,
      levels: {
        excellent: '视力优良',
        normal: '正常视力',
        mild_loss: '轻度视力下降',
        moderate_loss: '中度视力下降',
        severe_loss: '明显视力下降',
      } as Record<VisionLevel, string>,
      metricDecimal: '小数视力',
      metricSnellen20: 'Snellen (20 ft)',
      metricSnellen6: 'Snellen (6 m)',
      metricLogmar: 'logMAR',
      metricFivePoint: '五分记录法',
      metricMyopiaApprox: '近视度数近似值（经验参考）',
      emmetropiaNote: '≥ 1.0（正视范围，无近视估算）',
      approxRangePrefix: '常见经验区间',
      bilateralTitle: '双眼对比分析 (OD vs OS)',
      betterEyeLabel: '视力较佳眼',
      betterOd: '右眼 (OD)',
      betterOs: '左眼 (OS)',
      betterEqual: '双眼一致',
      logMarDiffLabel: 'logMAR 差值',
      diopterDiffLabel: '估算屈光差',
      anisometropiaWarn:
        '双眼估算屈光差 ≥ 2.50 D（约 250 度），提示可能存在屈光参差，建议及时到正规眼科或视光中心验光检查。',
      anisometropiaOk: '双眼视力及估算屈光差处于常见对称区间（< 2.50 D）。',
      tableTitle: '视力制式与近视度数近似对照表',
      tableSub: '点击任意一行可快速填入左右眼；近视度数为经验近似值，仅供科普参考。',
      colDecimal: '小数视力',
      colFivePoint: '五分记录',
      colSnellen20: 'Snellen (20 ft)',
      colSnellen6: 'Snellen (6 m)',
      colLogmar: 'logMAR',
      colDiopter: '近似屈光度',
      colDegrees: '近似度数',
      colLevel: '视力分级',
      badgeOd: '右眼',
      badgeOs: '左眼',
      reportHeader: 'DevToolBox 视力换算报告',
      reportOd: '右眼 (OD)',
      reportOs: '左眼 (OS)',
      reportDiff: '双眼差值',
      reportDisclaimer: '注：近视度数换算为经验近似值，仅供科普参考，不能替代专业验光。',
      errors: {
        empty_input: '请输入视力数值。',
        invalid_unit: '不支持的视力制式。',
        invalid_number: '请输入有效数字。',
        invalid_snellen_format: 'Snellen 分数格式无效，请输入如 20/40 或 6/12。',
        snellen_non_positive: 'Snellen 分子与分母必须大于 0。',
        decimal_out_of_range: `小数视力需在 ${MIN_DECIMAL_ACUITY}–${MAX_DECIMAL_ACUITY} 之间。`,
        snellen_out_of_range: `换算后的小数视力需在 ${MIN_DECIMAL_ACUITY}–${MAX_DECIMAL_ACUITY} 之间。`,
        logmar_out_of_range: `logMAR 需在 ${MIN_LOGMAR} 至 ${MAX_LOGMAR} 之间。`,
        diopter_positive_not_supported:
          '正屈光度（+D，通常对应远视）无法按近视经验曲线换算，请输入 0 或负数（如 -1.50）。',
        diopter_out_of_range: `近视屈光度需在 ${MIN_MYOPIA_DIOPTER.toFixed(2)} 至 ${MAX_MYOPIA_DIOPTER.toFixed(2)} D 之间。`,
        degrees_negative_not_supported: '近视度数需为非负数（如 150 度对应 -1.50 D）。',
        degrees_out_of_range: `近视度数需在 ${MIN_MYOPIA_DEGREES}–${MAX_MYOPIA_DEGREES} 度之间。`,
      } as Record<VisionErrorCode, string>,
    }
  }, [language])

  const levelBadgeStyles: Record<VisionLevel, string> = {
    excellent:
      'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    normal:
      'bg-sky-100 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300 border-sky-200 dark:border-sky-800',
    mild_loss:
      'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    moderate_loss:
      'bg-orange-100 text-orange-700 dark:bg-orange-900/50 dark:text-orange-300 border-orange-200 dark:border-orange-800',
    severe_loss:
      'bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300 border-red-200 dark:border-red-800',
  }

  const handleUnitChange = (eye: 'od' | 'os', nextUnit: VisionInputUnit) => {
    if (eye === 'od') {
      if (bilateral.od.ok) {
        setOdValue(formatResultForUnit(bilateral.od.data, nextUnit))
      }
      setOdUnit(nextUnit)
    } else {
      if (bilateral.os.ok) {
        setOsValue(formatResultForUnit(bilateral.os.data, nextUnit))
      }
      setOsUnit(nextUnit)
    }
  }

  const applyPreset = (preset: VisionPreset) => {
    setOdUnit(preset.odUnit)
    setOdValue(preset.odValue)
    setOsUnit(preset.osUnit)
    setOsValue(preset.osValue)
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
  }

  const handleSyncOdToOs = () => {
    setOsUnit(odUnit)
    setOsValue(odValue)
  }

  const applyReferenceRow = (decimal: number) => {
    const str = String(decimal)
    setOdUnit('decimal')
    setOdValue(str)
    setOsUnit('decimal')
    setOsValue(str)
  }

  const copyReportText = useMemo(() => {
    const formatEyeLine = (label: string, res: EyeVisionResult) =>
      `${label}: ${ui.metricDecimal} ${res.decimal} | ${res.snellen20Formatted} | ${res.snellen6Formatted} | logMAR ${res.logMar.toFixed(2)} | ${ui.metricFivePoint} ${res.fivePoint} | ~${formatDiopter(res.approxDiopterStep)} (${res.approxDegreesStep}°)`

    const lines: string[] = [ui.reportHeader]
    if (bilateral.od.ok) {
      lines.push(formatEyeLine(ui.reportOd, bilateral.od.data))
    }
    if (bilateral.os.ok) {
      lines.push(formatEyeLine(ui.reportOs, bilateral.os.data))
    }
    if (bilateral.bothValid && bilateral.logMarDiff !== null && bilateral.approxDiopterDiff !== null) {
      lines.push(
        `${ui.reportDiff}: logMAR Δ=${bilateral.logMarDiff.toFixed(2)}, ~${bilateral.approxDiopterDiff.toFixed(2)} D (${bilateral.approxDegreesDiff}°)`
      )
    }
    lines.push(ui.reportDisclaimer)
    return bilateral.od.ok || bilateral.os.ok ? lines.join('\n') : ''
  }, [bilateral, ui])

  const renderEyeCard = (
    eye: 'od' | 'os',
    title: string,
    unit: VisionInputUnit,
    value: string,
    setValue: (v: string) => void,
    res: EyeConversionResult
  ) => {
    const eyeData = 'data' in res ? res.data : null
    const eyeError = 'error' in res ? res.error : null

    return (
      <div className="card p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Eye className="w-4 h-4 text-brand-500" />
          <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">{title}</h2>
        </div>

        <div className="flex items-center gap-2">
          {eye === 'os' && (
            <button
              type="button"
              onClick={handleSyncOdToOs}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-md border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
            >
              <Copy className="w-3 h-3" />
              <span>{ui.syncFromOd}</span>
            </button>
          )}
          {eyeData && (
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                levelBadgeStyles[eyeData.level]
              }`}
            >
              {ui.levels[eyeData.level]}
            </span>
          )}
        </div>
      </div>

      {/* Unit Selector */}
      <div className="space-y-1.5">
        <div className="text-xs font-medium text-gray-500 dark:text-gray-400">{ui.unitLabel}</div>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
          {UNIT_OPTIONS.map(opt => (
            <button
              key={opt}
              type="button"
              onClick={() => handleUnitChange(eye, opt)}
              className={`px-2 py-1.5 text-xs font-medium rounded-lg border transition-colors truncate ${
                unit === opt
                  ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300'
                  : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-600'
              }`}
            >
              {ui.unitLabels[opt]}
            </button>
          ))}
        </div>
      </div>

      {/* Value Input */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={`vision-${eye}-input`}
            className="text-xs font-medium text-gray-600 dark:text-gray-400"
          >
            {ui.valueLabel} ({ui.unitLabels[unit]})
          </label>
          <span className="text-xs text-gray-400 dark:text-gray-500">{ui.unitHints[unit]}</span>
        </div>
        <input
          id={`vision-${eye}-input`}
          type="text"
          inputMode={unit === 'snellen20' || unit === 'snellen6' ? 'text' : 'decimal'}
          value={value}
          onChange={e => setValue(e.target.value)}
          placeholder={ui.unitPlaceholders[unit]}
          className="input-field font-mono text-base"
        />
      </div>

      {/* Output or Error */}
      {eyeError ? (
        <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50/80 dark:bg-red-950/30 p-3 flex items-start gap-2 text-xs text-red-700 dark:text-red-300">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{ui.errors[eyeError]}</span>
        </div>
      ) : eyeData ? (
        <div className="space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200/80 dark:border-gray-700/80 p-3">
              <div className="text-[11px] text-gray-500 dark:text-gray-400">{ui.metricDecimal}</div>
              <div className="mt-0.5 text-lg font-bold font-mono text-gray-900 dark:text-gray-100">
                {eyeData.decimal.toFixed(2)}
              </div>
            </div>

            <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200/80 dark:border-gray-700/80 p-3">
              <div className="text-[11px] text-gray-500 dark:text-gray-400">{ui.metricSnellen20}</div>
              <div className="mt-0.5 text-lg font-bold font-mono text-gray-900 dark:text-gray-100">
                {eyeData.snellen20Formatted}
              </div>
            </div>

            <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200/80 dark:border-gray-700/80 p-3">
              <div className="text-[11px] text-gray-500 dark:text-gray-400">{ui.metricSnellen6}</div>
              <div className="mt-0.5 text-lg font-bold font-mono text-gray-900 dark:text-gray-100">
                {eyeData.snellen6Formatted}
              </div>
            </div>

            <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200/80 dark:border-gray-700/80 p-3">
              <div className="text-[11px] text-gray-500 dark:text-gray-400">{ui.metricLogmar}</div>
              <div className="mt-0.5 text-lg font-bold font-mono text-gray-900 dark:text-gray-100">
                {eyeData.logMar.toFixed(2)}
              </div>
            </div>

            <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200/80 dark:border-gray-700/80 p-3">
              <div className="text-[11px] text-gray-500 dark:text-gray-400">{ui.metricFivePoint}</div>
              <div className="mt-0.5 text-lg font-bold font-mono text-gray-900 dark:text-gray-100">
                {eyeData.fivePoint.toFixed(2)}
              </div>
            </div>

            <div className="rounded-lg bg-brand-50/70 dark:bg-brand-950/30 border border-brand-200/80 dark:border-brand-800/70 p-3">
              <div className="text-[11px] text-brand-700 dark:text-brand-300">
                {ui.metricMyopiaApprox}
              </div>
              {eyeData.isNormalOrBetter ? (
                <div className="mt-0.5 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                  0.00 D (0°)
                </div>
              ) : (
                <div className="mt-0.5 text-base font-bold font-mono text-brand-700 dark:text-brand-300">
                  {formatDiopter(eyeData.approxDiopterStep)} ({eyeData.approxDegreesStep}°)
                </div>
              )}
            </div>
          </div>

          <div className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 shrink-0 text-gray-400" />
            {eyeData.isNormalOrBetter ? (
              <span>{ui.emmetropiaNote}</span>
            ) : (
              <span>
                {ui.approxRangePrefix}: {eyeData.approxDiopterRange[0].toFixed(2)} ~{' '}
                {eyeData.approxDiopterRange[1].toFixed(2)} D ({eyeData.approxDegreesRange[0]}° ~{' '}
                {eyeData.approxDegreesRange[1]}°)
              </span>
            )}
          </div>
        </div>
      ) : null}
    </div>
    )
  }

  return (
    <ToolPage>
      <div className="flex flex-col gap-5">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {ui.presetsLabel}:
            </span>
            {VISION_PRESETS.map(preset => (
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
            <button type="button" onClick={handleReset} className="btn-secondary btn-sm">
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

        {/* Empirical Disclaimer */}
        <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="text-sm font-semibold text-amber-900 dark:text-amber-200">
              {ui.disclaimerTitle}
            </div>
            <p className="text-xs leading-relaxed text-amber-800 dark:text-amber-300/90">
              {ui.disclaimerText}
            </p>
          </div>
        </div>

        {/* Bilateral Input & Result Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {renderEyeCard('od', ui.rightEyeTitle, odUnit, odValue, setOdValue, bilateral.od)}
          {renderEyeCard('os', ui.leftEyeTitle, osUnit, osValue, setOsValue, bilateral.os)}
        </div>

        {/* Bilateral Comparison Summary */}
        {bilateral.bothValid && (
          <div className="card p-5 space-y-3">
            <div className="flex items-center gap-2">
              <ArrowLeftRight className="w-4 h-4 text-brand-500" />
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {ui.bilateralTitle}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200/80 dark:border-gray-700/80 p-3">
                <div className="text-xs text-gray-500 dark:text-gray-400">{ui.betterEyeLabel}</div>
                <div className="mt-1 text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {bilateral.betterEye === 'od'
                    ? ui.betterOd
                    : bilateral.betterEye === 'os'
                      ? ui.betterOs
                      : ui.betterEqual}
                </div>
              </div>

              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200/80 dark:border-gray-700/80 p-3">
                <div className="text-xs text-gray-500 dark:text-gray-400">{ui.logMarDiffLabel}</div>
                <div className="mt-1 text-sm font-semibold font-mono text-gray-900 dark:text-gray-100">
                  {bilateral.logMarDiff?.toFixed(2)}
                </div>
              </div>

              <div className="rounded-lg bg-gray-50 dark:bg-gray-800/60 border border-gray-200/80 dark:border-gray-700/80 p-3">
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  {ui.diopterDiffLabel}
                </div>
                <div className="mt-1 text-sm font-semibold font-mono text-gray-900 dark:text-gray-100">
                  {bilateral.approxDiopterDiff?.toFixed(2)} D ({bilateral.approxDegreesDiff}°)
                </div>
              </div>
            </div>

            <div
              className={`rounded-lg px-3 py-2 text-xs flex items-center gap-2 ${
                bilateral.anisometropiaRisk
                  ? 'bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-900/60'
                  : 'bg-emerald-50/70 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-900/50'
              }`}
            >
              {bilateral.anisometropiaRisk ? (
                <AlertTriangle className="w-4 h-4 shrink-0" />
              ) : (
                <Info className="w-4 h-4 shrink-0" />
              )}
              <span>
                {bilateral.anisometropiaRisk ? ui.anisometropiaWarn : ui.anisometropiaOk}
              </span>
            </div>
          </div>
        )}

        {/* Reference Table */}
        <div className="card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Table2 className="w-4 h-4 text-brand-500" />
                <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  {ui.tableTitle}
                </h2>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{ui.tableSub}</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-800 text-left text-gray-500 dark:text-gray-400">
                  <th className="py-2.5 px-3 font-medium">{ui.colDecimal}</th>
                  <th className="py-2.5 px-3 font-medium">{ui.colFivePoint}</th>
                  <th className="py-2.5 px-3 font-medium">{ui.colSnellen20}</th>
                  <th className="py-2.5 px-3 font-medium">{ui.colSnellen6}</th>
                  <th className="py-2.5 px-3 font-medium">{ui.colLogmar}</th>
                  <th className="py-2.5 px-3 font-medium">{ui.colDiopter}</th>
                  <th className="py-2.5 px-3 font-medium">{ui.colDegrees}</th>
                  <th className="py-2.5 px-3 font-medium">{ui.colLevel}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                {VISION_REFERENCE_TABLE.map(row => {
                  const matchesOd =
                    bilateral.od.ok && Math.abs(bilateral.od.data.decimal - row.decimal) < 0.015
                  const matchesOs =
                    bilateral.os.ok && Math.abs(bilateral.os.data.decimal - row.decimal) < 0.015
                  const highlighted = matchesOd || matchesOs

                  return (
                    <tr
                      key={row.decimal}
                      onClick={() => applyReferenceRow(row.decimal)}
                      className={`cursor-pointer transition-colors ${
                        highlighted
                          ? 'bg-brand-50/70 dark:bg-brand-950/30'
                          : 'hover:bg-gray-50 dark:hover:bg-gray-800/40'
                      }`}
                    >
                      <td className="py-2 px-3 font-mono font-semibold text-gray-900 dark:text-gray-100">
                        <div className="flex items-center gap-1.5">
                          <span>{row.decimal.toFixed(2)}</span>
                          {matchesOd && (
                            <span className="px-1.5 py-0.5 text-[10px] rounded bg-brand-600 text-white font-sans">
                              {ui.badgeOd}
                            </span>
                          )}
                          {matchesOs && (
                            <span className="px-1.5 py-0.5 text-[10px] rounded bg-sky-600 text-white font-sans">
                              {ui.badgeOs}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2 px-3 font-mono">{row.fivePoint.toFixed(2)}</td>
                      <td className="py-2 px-3 font-mono">{row.snellen20}</td>
                      <td className="py-2 px-3 font-mono">{row.snellen6}</td>
                      <td className="py-2 px-3 font-mono">{row.logMar.toFixed(2)}</td>
                      <td className="py-2 px-3 font-mono">{formatDiopter(row.approxDiopter)}</td>
                      <td className="py-2 px-3 font-mono">{row.approxDegrees}°</td>
                      <td className="py-2 px-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                            levelBadgeStyles[row.level]
                          }`}
                        >
                          {ui.levels[row.level]}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
