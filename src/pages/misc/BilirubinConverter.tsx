import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  BILIRUBIN_MILD_HIGH_UMOL_L,
  BILIRUBIN_MODERATE_HIGH_UMOL_L,
  BILIRUBIN_NORMAL_HIGH_UMOL_L,
  BILIRUBIN_NORMAL_LOW_UMOL_L,
  BILIRUBIN_REFERENCE_RANGES,
  BILIRUBIN_SUBCLINICAL_HIGH_UMOL_L,
  BILIRUBIN_UMOL_PER_MG_DL,
  MAX_BILIRUBIN_MG_DL,
  MAX_BILIRUBIN_UMOL_L,
  MIN_BILIRUBIN_MG_DL,
  MIN_BILIRUBIN_UMOL_L,
  convertBilirubin,
  parseAndCalculateBilirubin,
  type BilirubinBand,
  type BilirubinErrorCode,
  type BilirubinUnit,
} from '../../lib/bilirubinConverter'
import {
  Activity,
  AlertCircle,
  Calculator,
  Droplets,
  Info,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react'

interface BilirubinPreset {
  id: 'normal_08mg' | 'cutoff_171umol' | 'subclinical_25umol' | 'mild_5mg'
  unit: BilirubinUnit
  value: string
}

const PRESETS: readonly BilirubinPreset[] = [
  { id: 'normal_08mg', unit: 'mg_dl', value: '0.8' },
  { id: 'cutoff_171umol', unit: 'umol_l', value: '17.1' },
  { id: 'subclinical_25umol', unit: 'umol_l', value: '25' },
  { id: 'mild_5mg', unit: 'mg_dl', value: '5' },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAND_BADGE_COLORS: Record<BilirubinBand, string> = {
  low: 'bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-900/40 dark:text-sky-300 dark:border-sky-800',
  normal:
    'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800',
  subclinical:
    'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800',
  mild: 'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/40 dark:text-orange-300 dark:border-orange-800',
  moderate:
    'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/40 dark:text-red-300 dark:border-red-800',
  severe:
    'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900/40 dark:text-rose-300 dark:border-rose-800',
}

interface SpectrumSegment {
  band: BilirubinBand
  min: number
  max: number
  startPct: number
  widthPct: number
  color: string
  title: string
}

const SPECTRUM_MAX_DISPLAY = 600

const SPECTRUM_SEGMENTS: readonly SpectrumSegment[] = [
  {
    band: 'low',
    min: 0,
    max: BILIRUBIN_NORMAL_LOW_UMOL_L,
    startPct: 0,
    widthPct: 12,
    color: 'bg-sky-400',
    title: '< 3.4',
  },
  {
    band: 'normal',
    min: BILIRUBIN_NORMAL_LOW_UMOL_L,
    max: BILIRUBIN_NORMAL_HIGH_UMOL_L,
    startPct: 12,
    widthPct: 22,
    color: 'bg-emerald-500',
    title: '3.4 – 17.1',
  },
  {
    band: 'subclinical',
    min: BILIRUBIN_NORMAL_HIGH_UMOL_L,
    max: BILIRUBIN_SUBCLINICAL_HIGH_UMOL_L,
    startPct: 34,
    widthPct: 18,
    color: 'bg-amber-400',
    title: '17.2 – 34.2',
  },
  {
    band: 'mild',
    min: BILIRUBIN_SUBCLINICAL_HIGH_UMOL_L,
    max: BILIRUBIN_MILD_HIGH_UMOL_L,
    startPct: 52,
    widthPct: 20,
    color: 'bg-orange-400',
    title: '34.3 – 171',
  },
  {
    band: 'moderate',
    min: BILIRUBIN_MILD_HIGH_UMOL_L,
    max: BILIRUBIN_MODERATE_HIGH_UMOL_L,
    startPct: 72,
    widthPct: 16,
    color: 'bg-red-500',
    title: '171.1 – 342',
  },
  {
    band: 'severe',
    min: BILIRUBIN_MODERATE_HIGH_UMOL_L,
    max: SPECTRUM_MAX_DISPLAY,
    startPct: 88,
    widthPct: 12,
    color: 'bg-rose-600',
    title: '> 342',
  },
] as const

const SPECTRUM_TICKS: readonly { pct: number; label: string }[] = [
  { pct: 0, label: '0' },
  { pct: 12, label: '3.4' },
  { pct: 34, label: '17.1' },
  { pct: 52, label: '34.2' },
  { pct: 72, label: '171' },
  { pct: 88, label: '342' },
  { pct: 100, label: '600+' },
]

function computeGaugePct(umolL: number): number {
  for (const seg of SPECTRUM_SEGMENTS) {
    if (umolL <= seg.max + 1e-9 || seg.band === 'severe') {
      const span = seg.max - seg.min
      const ratio = span > 0 ? Math.max(0, Math.min(1, (umolL - seg.min) / span)) : 0
      const pct = seg.startPct + ratio * seg.widthPct
      return Math.max(1, Math.min(99, pct))
    }
  }
  return 99
}

const UNIT_OPTIONS: readonly { id: BilirubinUnit; label: string }[] = [
  { id: 'umol_l', label: 'µmol/L' },
  { id: 'mg_dl', label: 'mg/dL' },
]

export default function BilirubinConverter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<BilirubinUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculateBilirubin({ value, unit }),
    [value, unit]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const error = !result.ok && 'error' in result ? result.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle:
          'For Reference Only · Cannot Replace Medical Judgment · Lab Ranges Vary',
        disclaimerBody:
          'Adult total bilirubin reference intervals vary across laboratories and assay methods (many labs set the upper limit at 17.1 µmol/L [1.0 mg/dL] or 20.5 µmol/L [1.2 mg/dL]). Determining the cause of jaundice or elevated bilirubin requires evaluating direct (conjugated) vs. indirect (unconjugated) bilirubin along with liver panels and clinical assessment. Neonatal bilirubin uses separate hour-specific nomograms.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          normal_08mg: '0.8 mg/dL (Typical Normal)',
          cutoff_171umol: '17.1 µmol/L (1.0 mg/dL Cutoff)',
          subclinical_25umol: '25 µmol/L (Subclinical)',
          mild_5mg: '5 mg/dL (Mild Jaundice)',
        } as Record<BilirubinPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle: 'Total Bilirubin Unit Converter (mg/dL ↔ µmol/L)',
        unitLabel: 'Input Unit',
        inputLabel: 'Serum Total Bilirubin Value',
        inputHint:
          unit === 'umol_l'
            ? `Valid range: ${MIN_BILIRUBIN_UMOL_L}–${MAX_BILIRUBIN_UMOL_L} µmol/L · 1 mg/dL = ${BILIRUBIN_UMOL_PER_MG_DL} µmol/L`
            : `Valid range: ${MIN_BILIRUBIN_MG_DL}–${MAX_BILIRUBIN_MG_DL} mg/dL · 1 mg/dL = ${BILIRUBIN_UMOL_PER_MG_DL} µmol/L`,
        resultsTitle: 'Converted Values & Reference Tier',
        roundedIntLabel: 'Rounded Integer',
        factorLabels: {
          umol_l: `1 mg/dL = ${BILIRUBIN_UMOL_PER_MG_DL} µmol/L`,
          mg_dl: `µmol/L ÷ ${BILIRUBIN_UMOL_PER_MG_DL}`,
        },
        spectrumTitle: 'Reference Scale (µmol/L, piecewise)',
        bands: {
          low: 'Below Typical Lower Limit',
          normal: 'Within Typical Adult Reference',
          subclinical: 'Subclinical / Mild Elevation (17.2–34.2)',
          mild: 'Mild Jaundice Range (34.3–171.0)',
          moderate: 'Moderate Jaundice Range (171.1–342.0)',
          severe: 'Severe Elevation (> 342.0)',
        } as Record<BilirubinBand, string>,
        refSectionTitle: 'Common Adult Total Bilirubin Reference Intervals & Grading',
        refSectionSubtitle:
          'Reference intervals depend on the testing laboratory (many modern labs treat up to 20.5 µmol/L or 1.2 mg/dL as normal; classical clinical grading uses 17.1 / 34.2 / 171 / 342 µmol/L). Always compare with your lab report and evaluate direct vs. indirect fractions with a physician.',
        tableTitle: 'Adult Serum Total Bilirubin Reference & Jaundice Tiers',
        colCategory: 'Tier / Category',
        colUmol: 'µmol/L',
        colMgDl: 'mg/dL',
        colNote: 'Clinical Context (Reference Only)',
        rowLabels: {
          low: 'Below Typical Lower Limit',
          normal: 'Classical Adult Reference Range',
          subclinical: 'Subclinical / Occult Elevation',
          mild: 'Mild Jaundice Range',
          moderate: 'Moderate Jaundice Range',
          severe: 'Severe / Marked Elevation',
        } as Record<BilirubinBand, string>,
        rowNotes: {
          low: 'Generally not clinically significant on its own; check lab lower limit.',
          normal: 'Many labs extend the upper normal limit to ~20.5 µmol/L (1.2 mg/dL).',
          subclinical: 'Above 17.1 µmol/L without obvious visible scleral icterus in most adults.',
          mild: 'Scleral or skin yellowing often becomes noticeable above 34.2 µmol/L (2.0 mg/dL).',
          moderate: 'Moderately elevated total bilirubin; prompt physician evaluation needed.',
          severe: 'Markedly elevated; requires urgent clinical workup for underlying cause.',
        } as Record<BilirubinBand, string>,
        formulaSectionTitle: 'Conversion Formula & Clinical Caveats',
        caveats: [
          {
            title: 'Exact Conversion Factor',
            desc: `Total bilirubin molar mass is ~584.66 g/mol, giving 1 mg/dL = ${BILIRUBIN_UMOL_PER_MG_DL} µmol/L (µmol/L = mg/dL × 17.1; mg/dL = µmol/L ÷ 17.1). Examples: 1.0 mg/dL = 17.1 µmol/L; 2.0 mg/dL = 34.2 µmol/L; 85.5 µmol/L = 5.00 mg/dL.`,
          },
          {
            title: 'Direct vs. Indirect Bilirubin Matters',
            desc: 'Total bilirubin alone cannot identify the cause of jaundice. Physicians interpret direct (conjugated) vs. indirect (unconjugated) bilirubin alongside liver enzymes and clinical findings to distinguish pre-hepatic (e.g., hemolysis, Gilbert syndrome), hepatocellular, and cholestatic/obstructive causes.',
          },
          {
            title: 'Laboratory & Fasting Variations',
            desc: 'Different analyzers and hospital labs use different normal upper limits (e.g., 17.1, 20.5, or 21 µmol/L). Prolonged fasting, dehydration, strenuous exercise, or benign Gilbert syndrome can mildly raise indirect bilirubin.',
          },
          {
            title: 'Adult Intervals Only (Not Neonatal)',
            desc: 'Newborns commonly have physiological jaundice with much higher bilirubin thresholds determined by hour-of-life and gestational age nomograms. Do not apply adult reference tiers to neonates.',
          },
        ],
        reportTitle: 'DevToolBox Total Bilirubin Unit Conversion Report',
        reportBandPrefix: 'Reference Tier',
        reportDisclaimer:
          'Disclaimer: Reference intervals vary by laboratory. Jaundice cause requires direct/indirect bilirubin and clinical evaluation. For reference only; cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported bilirubin unit.',
          empty_value: 'Please enter a total bilirubin value.',
          invalid_value: 'Please enter a valid numeric value.',
          non_positive_value: 'Value must be greater than 0.',
          value_out_of_range: `Value must be between ${MIN_BILIRUBIN_UMOL_L} and ${MAX_BILIRUBIN_UMOL_L} µmol/L (${MIN_BILIRUBIN_MG_DL}–${MAX_BILIRUBIN_MG_DL} mg/dL).`,
        } as Record<BilirubinErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の診断に代わるものではありません・基準範囲は検査機関により異なります',
        disclaimerBody:
          '成人の総ビリルビン基準範囲は検査機関や測定法により異なります（上限を 17.1 µmol/L [1.0 mg/dL] または 20.5 µmol/L [1.2 mg/dL] とする施設が多くあります）。黄疸の原因特定には直接（抱合型）・間接（非抱合型）ビリルビンの分画や肝機能検査、医師による臨床評価が必要です。新生児には別の時間別基準（ノモグラム）が用いられます。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          normal_08mg: '0.8 mg/dL（一般的な正常例）',
          cutoff_171umol: '17.1 µmol/L（1.0 mg/dL 境界）',
          subclinical_25umol: '25 µmol/L（潜在性軽度上昇）',
          mild_5mg: '5 mg/dL（軽度黄疸域例）',
        } as Record<BilirubinPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle: '総ビリルビン 単位換算（mg/dL ↔ µmol/L）',
        unitLabel: '入力単位',
        inputLabel: '血清総ビリルビン値',
        inputHint:
          unit === 'umol_l'
            ? `有効範囲: ${MIN_BILIRUBIN_UMOL_L}–${MAX_BILIRUBIN_UMOL_L} µmol/L · 1 mg/dL = ${BILIRUBIN_UMOL_PER_MG_DL} µmol/L`
            : `有効範囲: ${MIN_BILIRUBIN_MG_DL}–${MAX_BILIRUBIN_MG_DL} mg/dL · 1 mg/dL = ${BILIRUBIN_UMOL_PER_MG_DL} µmol/L`,
        resultsTitle: '換算結果と参考区分',
        roundedIntLabel: '整数丸め',
        factorLabels: {
          umol_l: `1 mg/dL = ${BILIRUBIN_UMOL_PER_MG_DL} µmol/L`,
          mg_dl: `µmol/L ÷ ${BILIRUBIN_UMOL_PER_MG_DL}`,
        },
        spectrumTitle: '参考スケール (µmol/L・区間分割)',
        bands: {
          low: '一般的な参考下限未満',
          normal: '一般的な成人参考範囲内',
          subclinical: '軽度・潜在性上昇域（17.2–34.2）',
          mild: '軽度黄疸域目安（34.3–171.0）',
          moderate: '中等度黄疸域目安（171.1–342.0）',
          severe: '高度上昇・重度黄疸域（> 342.0）',
        } as Record<BilirubinBand, string>,
        refSectionTitle: '成人 総ビリルビンの一般的な参考範囲と黄疸区分',
        refSectionSubtitle:
          '検査機関により基準上限は異なります（20.5 µmol/L / 1.2 mg/dL までを正常とする施設も多くあります。古典的区分では 17.1 / 34.2 / 171 / 342 µmol/L が目安とされます）。必ず検査表の基準値を確認し、直接・間接ビリルビン分画を含めて医師にご相談ください。',
        tableTitle: '成人 血清総ビリルビン 参考範囲・黄疸区分対照表',
        colCategory: '参考区分',
        colUmol: 'µmol/L',
        colMgDl: 'mg/dL',
        colNote: '補足説明（参考用）',
        rowLabels: {
          low: '参考下限未満',
          normal: '成人 一般参考範囲',
          subclinical: '潜在性（顕性前）上昇域',
          mild: '軽度黄疸域',
          moderate: '中等度黄疸域',
          severe: '重度上昇域',
        } as Record<BilirubinBand, string>,
        rowNotes: {
          low: '単独で臨床的意義を持つことは少なく、施設の下限値をご確認ください。',
          normal: '近年は 20.5 µmol/L（1.2 mg/dL）程度までを基準上限とする検査機関も多いです。',
          subclinical: '肉眼的な強膜黄染が目立ちにくい軽度上昇域です。',
          mild: '一般に 34.2 µmol/L（2.0 mg/dL）を超えると眼球結膜の黄染が気づかれやすくなります。',
          moderate: '中等度の上昇です。早めの医療機関受診・精査が推奨されます。',
          severe: '著明な高値です。速やかに医師の評価・原因精査を受けてください。',
        } as Record<BilirubinBand, string>,
        formulaSectionTitle: '換算式と臨床上の注意点',
        caveats: [
          {
            title: '正確な単位換算係数',
            desc: `ビリルビンの分子量（約 584.66 g/mol）より、1 mg/dL = ${BILIRUBIN_UMOL_PER_MG_DL} µmol/L（µmol/L = mg/dL × 17.1、mg/dL = µmol/L ÷ 17.1）となります。例：1.0 mg/dL = 17.1 µmol/L、2.0 mg/dL = 34.2 µmol/L、85.5 µmol/L = 5.00 mg/dL。`,
          },
          {
            title: '直接・間接ビリルビンと臨床評価',
            desc: '総ビリルビンだけでは黄疸の原因は判別できません。直接（抱合型）と間接（非抱合型）の比率、AST/ALT/ALP/GGT、溶血指標、画像検査などを合わせて肝前性（溶血・ジルベール症候群など）・肝細胞性・胆汁うっ滞性（閉塞性）を見極める必要があります。',
          },
          {
            title: '検査機関差と生理的変動',
            desc: '施設ごとに正常上限（17.1 / 20.5 / 21 µmol/L 等）が異なります。長時間の絶食、脱水、激しい運動、体質性黄疸（Gilbert 症候群）などでも軽度上昇することがあります。',
          },
          {
            title: '成人用参考範囲（新生児には非適用）',
            desc: '新生児黄疸では生後時間数や在胎週数に応じた専用ノモグラムで判断します。本ページの成人参考区分を新生児に当てはめないでください。',
          },
        ],
        reportTitle: 'DevToolBox 総ビリルビン単位換算レポート',
        reportBandPrefix: '参考区分',
        reportDisclaimer:
          '免責事項: 基準範囲は検査機関により異なります。黄疸の原因特定には直接/間接ビリルビン分画と臨床評価が必要です。参考用であり医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応の単位です。',
          empty_value: '総ビリルビン値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_BILIRUBIN_UMOL_L}–${MAX_BILIRUBIN_UMOL_L} µmol/L（${MIN_BILIRUBIN_MG_DL}–${MAX_BILIRUBIN_MG_DL} mg/dL）です。`,
        } as Record<BilirubinErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 参考区间因实验室而异',
      disclaimerBody:
        '成人总胆红素参考区间因医院实验室与检测试剂而异（部分实验室正常上限为 17.1 µmol/L [1.0 mg/dL]，不少现代实验室为 20.5 µmol/L [1.2 mg/dL]）。判断黄疸或胆红素升高的成因，必须结合直接（结合）胆红素、间接（未结合）胆红素、肝功能酶学与临床评估；新生儿适用专门小时胆红素列线图，不适用成人区间。',
      presetsLabel: '快捷预设',
      presetNames: {
        normal_08mg: '0.8 mg/dL（常见正常例）',
        cutoff_171umol: '17.1 µmol/L（1.0 mg/dL 界值）',
        subclinical_25umol: '25 µmol/L（隐性偏高例）',
        mild_5mg: '5 mg/dL（轻度黄疸例）',
      } as Record<BilirubinPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle: '总胆红素单位双向换算（mg/dL ↔ µmol/L）',
      unitLabel: '输入单位',
      inputLabel: '血清总胆红素测定值',
      inputHint:
        unit === 'umol_l'
          ? `有效范围：${MIN_BILIRUBIN_UMOL_L}–${MAX_BILIRUBIN_UMOL_L} µmol/L · 1 mg/dL = ${BILIRUBIN_UMOL_PER_MG_DL} µmol/L`
          : `有效范围：${MIN_BILIRUBIN_MG_DL}–${MAX_BILIRUBIN_MG_DL} mg/dL · 1 mg/dL = ${BILIRUBIN_UMOL_PER_MG_DL} µmol/L`,
      resultsTitle: '换算结果与参考区间定位',
      roundedIntLabel: '整数约值',
      factorLabels: {
        umol_l: `1 mg/dL = ${BILIRUBIN_UMOL_PER_MG_DL} µmol/L`,
        mg_dl: `µmol/L ÷ ${BILIRUBIN_UMOL_PER_MG_DL}`,
      },
      spectrumTitle: '参考区间刻度 (µmol/L·分段刻度)',
      bands: {
        low: '低于常见参考下限',
        normal: '经典成人参考区间内',
        subclinical: '轻度升高 / 隐性黄疸区间（17.2–34.2）',
        mild: '轻度黄疸参考区间（34.3–171.0）',
        moderate: '中度黄疸参考区间（171.1–342.0）',
        severe: '重度黄疸参考区间（> 342.0）',
      } as Record<BilirubinBand, string>,
      refSectionTitle: '成人总胆红素常见参考区间分级与对照表',
      refSectionSubtitle:
        '各实验室正常上限略有不同（传统教材常以 3.4–17.1 µmol/L 为参考，部分检验科将上限设为 20.5 µmol/L / 1.2 mg/dL 或 21 µmol/L）。请以化验单所附区间为准，并由医生结合直接/间接胆红素综合评估。',
      tableTitle: '成人血清总胆红素常见参考分级对照表',
      colCategory: '参考分级',
      colUmol: 'µmol/L',
      colMgDl: 'mg/dL',
      colNote: '临床提示（仅供参考）',
      rowLabels: {
        low: '低于常见下限',
        normal: '成人常见参考区间',
        subclinical: '隐性黄疸 / 轻度升高',
        mild: '轻度黄疸区间',
        moderate: '中度黄疸区间',
        severe: '重度黄疸区间',
      } as Record<BilirubinBand, string>,
      rowNotes: {
        low: '单独偏低通常临床意义有限，请核对具体化验单下限。',
        normal: '部分实验室正常上限放宽至约 20.5 µmol/L（1.2 mg/dL）。',
        subclinical: '超过 17.1 µmol/L 但通常尚无明显肉眼可见的巩膜/皮肤黄染。',
        mild: '一般超过 34.2 µmol/L（2.0 mg/dL）时常可出现肉眼可见的巩膜黄染。',
        moderate: '胆红素中度升高，建议及时就医完善肝功分型与影像学检查。',
        severe: '显著升高，须尽快就医明确病因并干预。',
      } as Record<BilirubinBand, string>,
      formulaSectionTitle: '换算公式与临床注意事项',
      caveats: [
        {
          title: '精确换算系数',
          desc: `胆红素分子量约 584.66 g/mol，标准临床换算为 1 mg/dL = ${BILIRUBIN_UMOL_PER_MG_DL} µmol/L（µmol/L = mg/dL × 17.1；mg/dL = µmol/L ÷ 17.1）。例如：1.0 mg/dL = 17.1 µmol/L，2.0 mg/dL = 34.2 µmol/L，85.5 µmol/L = 5.00 mg/dL。`,
        },
        {
          title: '须结合直接/间接胆红素与临床评估',
          desc: '总胆红素单项无法确定黄疸病因。临床须结合直接（结合）胆红素、间接（未结合）胆红素比例，以及转氨酶、ALP/GGT、血常规、溶血指标与超声等检查，区分溶血性/体质性（肝前性）、肝细胞性或梗阻/胆汁淤积性黄疸。',
        },
        {
          title: '实验室差异与非疾病因素',
          desc: '不同医院仪器和试剂的参考上限存在差异（常见 17.1、20.5 或 21 µmol/L）。长时间空腹、饮水不足、剧烈运动或良性吉尔伯特综合征（Gilbert 综合征）也可能引起轻度升高。',
        },
        {
          title: '仅适用于成人参考（不适用新生儿）',
          desc: '新生儿生理性或病理性黄疸需依据出生小时龄、胎龄及光疗/换血列线图综合评估，切勿用成人标准套用新生儿胆红素结果。',
        },
      ],
      reportTitle: 'DevToolBox 总胆红素单位换算报告',
      reportBandPrefix: '参考定位',
      reportDisclaimer:
        '免责声明：参考区间因实验室而异，黄疸成因须结合直接/间接胆红素与临床评估；结果仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的胆红素单位。',
        empty_value: '请输入总胆红素数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '输入数值必须大于 0。',
        value_out_of_range: `请输入有效范围：${MIN_BILIRUBIN_UMOL_L}–${MAX_BILIRUBIN_UMOL_L} µmol/L（或 ${MIN_BILIRUBIN_MG_DL}–${MAX_BILIRUBIN_MG_DL} mg/dL）。`,
      } as Record<BilirubinErrorCode, string>,
    }
  }, [language, unit])

  const handleUnitSwitch = (nextUnit: BilirubinUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertBilirubin(parsed, unit, nextUnit)
      if (nextUnit === 'umol_l') {
        setValue(String(Math.round(converted * 10) / 10))
      } else {
        setValue(converted.toFixed(2))
      }
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: BilirubinPreset) => {
    setUnit(preset.unit)
    setValue(preset.value)
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
  }

  const gaugePct = useMemo(() => {
    if (!data) return 0
    return computeGaugePct(data.rawUmolL)
  }, [data])

  const reportText = useMemo(() => {
    if (!data) return ''
    const lines = [
      ui.reportTitle,
      '------------------------------',
      `µmol/L: ${data.umolL.toFixed(1)} µmol/L (~${data.umolLRoundedInt} µmol/L)`,
      `mg/dL:  ${data.mgDl.toFixed(2)} mg/dL`,
      `${ui.reportBandPrefix}: ${ui.bands[data.band]}`,
      '------------------------------',
      ui.reportDisclaimer,
    ]
    return lines.join('\n')
  }, [data, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Medical Disclaimer Banner */}
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 dark:border-amber-800/80 bg-amber-50/80 dark:bg-amber-950/30 p-4 text-sm text-amber-900 dark:text-amber-200">
          <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-semibold">{ui.disclaimerTitle}</div>
            <p className="text-xs sm:text-sm leading-relaxed text-amber-800/90 dark:text-amber-200/90">
              {ui.disclaimerBody}
            </p>
          </div>
        </div>

        {/* Presets & Actions Toolbar */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 dark:text-gray-400">
              <Sparkles className="w-3.5 h-3.5 text-brand-500" />
              {ui.presetsLabel}:
            </span>
            {PRESETS.map(p => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p)}
                className="px-2.5 py-1 rounded-lg text-xs font-medium border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 text-gray-700 dark:text-gray-300 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
              >
                {ui.presetNames[p.id]}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="btn-ghost btn-sm inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{ui.reset}</span>
            </button>
            <CopyButton text={reportText} label={ui.copyReport} />
          </div>
        </section>

        {/* Main Two-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Input Card */}
          <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-5">
            <div className="flex items-center gap-2">
              <Droplets className="w-5 h-5 text-brand-500" />
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {ui.converterTitle}
              </h2>
            </div>

            {/* Unit Selector */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                {ui.unitLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {UNIT_OPTIONS.map(opt => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleUnitSwitch(opt.id)}
                    className={`px-3 py-2 rounded-lg text-sm font-medium font-mono border transition-colors ${
                      unit === opt.id
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/40 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Value Input */}
            <div className="space-y-1.5">
              <label
                htmlFor="bilirubin-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="bilirubin-value-input"
                  type="number"
                  inputMode="decimal"
                  step={unit === 'mg_dl' ? '0.01' : '0.1'}
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {UNIT_OPTIONS.find(u => u.id === unit)?.label}
                </span>
              </div>
              <p className="text-xs text-gray-400">{ui.inputHint}</p>
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-sm text-red-700 dark:text-red-300">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{ui.errors[error]}</span>
              </div>
            )}
          </section>

          {/* Results Card */}
          <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {ui.resultsTitle}
              </h2>
              {data && (
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${BAND_BADGE_COLORS[data.band]}`}
                >
                  {ui.bands[data.band]}
                </span>
              )}
            </div>

            {data ? (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div
                    className={`rounded-xl border p-4 ${
                      unit === 'umol_l'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      µmol/L
                    </div>
                    <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.umolL.toFixed(1)}
                    </div>
                    <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {ui.roundedIntLabel}:{' '}
                      <span className="font-mono font-semibold text-gray-700 dark:text-gray-200">
                        {data.umolLRoundedInt}
                      </span>{' '}
                      · <span className="font-mono text-[11px]">{ui.factorLabels.umol_l}</span>
                    </div>
                  </div>

                  <div
                    className={`rounded-xl border p-4 ${
                      unit === 'mg_dl'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      mg/dL
                    </div>
                    <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.mgDl.toFixed(2)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.mg_dl}
                    </div>
                  </div>
                </div>

                {/* Spectrum Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                    <span>{ui.spectrumTitle}</span>
                    <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                      {data.umolL.toFixed(1)} µmol/L ({data.mgDl.toFixed(2)} mg/dL)
                    </span>
                  </div>
                  <div className="relative pt-2.5 pb-4">
                    <div className="h-3 w-full rounded-full overflow-hidden flex border border-gray-200 dark:border-gray-700">
                      {SPECTRUM_SEGMENTS.map(seg => (
                        <div
                          key={seg.band}
                          style={{ width: `${seg.widthPct}%` }}
                          className={seg.color}
                          title={seg.title}
                        />
                      ))}
                    </div>
                    <div
                      className="absolute top-1 -translate-x-1/2 pointer-events-none"
                      style={{ left: `${gaugePct}%` }}
                    >
                      <div className="w-3 h-5 rounded-sm bg-gray-900 dark:bg-white border-2 border-white dark:border-gray-900 shadow" />
                    </div>
                    <div className="relative mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400 h-4">
                      {SPECTRUM_TICKS.map((tick, idx) => (
                        <span
                          key={tick.label}
                          style={
                            idx === 0
                              ? { left: '0%' }
                              : idx === SPECTRUM_TICKS.length - 1
                                ? { right: '0%' }
                                : { left: `${tick.pct}%` }
                          }
                          className={`absolute ${
                            idx > 0 && idx < SPECTRUM_TICKS.length - 1
                              ? '-translate-x-1/2'
                              : ''
                          }`}
                        >
                          {tick.label}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-gray-200 dark:border-gray-800 p-8 text-center text-sm text-gray-400">
                {error ? ui.errors[error] : '—'}
              </div>
            )}
          </section>
        </div>

        {/* Reference Intervals Table */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-brand-500" />
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {ui.refSectionTitle}
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
              {ui.refSectionSubtitle}
            </p>
          </div>

          <div className="rounded-lg border border-gray-200 dark:border-gray-800 p-4 space-y-3">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
              {ui.tableTitle}
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                    <th className="py-2 pr-3 font-medium">{ui.colCategory}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colUmol}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colMgDl}</th>
                    <th className="py-2 font-medium">{ui.colNote}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                  {BILIRUBIN_REFERENCE_RANGES.map(row => (
                    <tr
                      key={row.id}
                      className={
                        data?.band === row.band
                          ? 'bg-brand-50/40 dark:bg-brand-950/20'
                          : undefined
                      }
                    >
                      <td className="py-2.5 pr-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${BAND_BADGE_COLORS[row.band]}`}
                        >
                          {ui.rowLabels[row.band]}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                        {row.umolRange}
                      </td>
                      <td className="py-2.5 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                        {row.mgDlRange}
                      </td>
                      <td className="py-2.5 text-xs text-gray-600 dark:text-gray-400">
                        {ui.rowNotes[row.band]}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Conversion Formulas & Clinical Caveats */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-brand-500" />
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
              {ui.formulaSectionTitle}
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {ui.caveats.map(item => (
              <div
                key={item.title}
                className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-3.5 space-y-1"
              >
                <div className="flex items-center gap-1.5 text-sm font-semibold text-gray-900 dark:text-gray-100">
                  <Info className="w-4 h-4 text-brand-500 flex-shrink-0" />
                  <span>{item.title}</span>
                </div>
                <p className="text-xs leading-relaxed text-gray-600 dark:text-gray-400">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </ToolPage>
  )
}
