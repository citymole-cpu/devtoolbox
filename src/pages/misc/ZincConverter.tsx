import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  MAX_ZINC_MG_L,
  MAX_ZINC_UG_DL,
  MAX_ZINC_UMOL_L,
  MIN_ZINC_MG_L,
  MIN_ZINC_UG_DL,
  MIN_ZINC_UMOL_L,
  ZINC_ATOMIC_WEIGHT,
  ZINC_MARKED_LOW_MAX_UG_DL,
  ZINC_MG_L_PER_UG_DL,
  ZINC_MILD_HIGH_MAX_UG_DL,
  ZINC_NORMAL_HIGH_UG_DL,
  ZINC_NORMAL_LOW_UG_DL,
  ZINC_REFERENCE_RANGES,
  ZINC_UG_DL_PER_MG_L,
  ZINC_UG_DL_PER_UMOL,
  ZINC_UMOL_PER_UG_DL,
  convertZinc,
  parseAndCalculateZinc,
  type ZincBand,
  type ZincErrorCode,
  type ZincUnit,
} from '../../lib/zincConverter'
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Calculator,
  Droplets,
  Info,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react'

interface ZincPreset {
  id:
    | 'normal_95ug'
    | 'normal_15umol'
    | 'low_62ug'
    | 'marked_low_42ug'
    | 'marked_high_200ug'
  unit: ZincUnit
  value: string
}

const PRESETS: readonly ZincPreset[] = [
  { id: 'normal_95ug', unit: 'ug_dl', value: '95' },
  { id: 'normal_15umol', unit: 'umol_l', value: '15.0' },
  { id: 'low_62ug', unit: 'ug_dl', value: '62' },
  { id: 'marked_low_42ug', unit: 'ug_dl', value: '42' },
  { id: 'marked_high_200ug', unit: 'ug_dl', value: '200' },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAND_BADGE_COLORS: Record<ZincBand, string> = {
  marked_low:
    'bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-900/40 dark:text-indigo-300 dark:border-indigo-800',
  low: 'bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-900/40 dark:text-sky-300 dark:border-sky-800',
  normal:
    'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800',
  mild_high:
    'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800',
  marked_high:
    'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900/40 dark:text-rose-300 dark:border-rose-800',
}

interface SpectrumSegment {
  band: ZincBand
  min: number
  max: number
  startPct: number
  widthPct: number
  color: string
  title: string
}

const SPECTRUM_MAX_DISPLAY_UG_DL = 240

const SPECTRUM_SEGMENTS: readonly SpectrumSegment[] = [
  {
    band: 'marked_low',
    min: MIN_ZINC_UG_DL,
    max: ZINC_MARKED_LOW_MAX_UG_DL,
    startPct: 0,
    widthPct: 18,
    color: 'bg-indigo-500',
    title: '< 50 µg/dL',
  },
  {
    band: 'low',
    min: ZINC_MARKED_LOW_MAX_UG_DL,
    max: ZINC_NORMAL_LOW_UG_DL,
    startPct: 18,
    widthPct: 14,
    color: 'bg-sky-400',
    title: '50 – 69.9 µg/dL',
  },
  {
    band: 'normal',
    min: ZINC_NORMAL_LOW_UG_DL,
    max: ZINC_NORMAL_HIGH_UG_DL,
    startPct: 32,
    widthPct: 36,
    color: 'bg-emerald-500',
    title: '70 – 120 µg/dL',
  },
  {
    band: 'mild_high',
    min: ZINC_NORMAL_HIGH_UG_DL,
    max: ZINC_MILD_HIGH_MAX_UG_DL,
    startPct: 68,
    widthPct: 16,
    color: 'bg-amber-400',
    title: '120.1 – 180 µg/dL',
  },
  {
    band: 'marked_high',
    min: ZINC_MILD_HIGH_MAX_UG_DL,
    max: SPECTRUM_MAX_DISPLAY_UG_DL,
    startPct: 84,
    widthPct: 16,
    color: 'bg-rose-600',
    title: '> 180 µg/dL',
  },
] as const

const SPECTRUM_TICKS: readonly { pct: number; label: string }[] = [
  { pct: 0, label: '1' },
  { pct: 18, label: '50' },
  { pct: 32, label: '70' },
  { pct: 68, label: '120' },
  { pct: 84, label: '180' },
  { pct: 100, label: '240+' },
]

function computeGaugePct(ugDl: number): number {
  for (const seg of SPECTRUM_SEGMENTS) {
    if (ugDl <= seg.max + 1e-9 || seg.band === 'marked_high') {
      const span = seg.max - seg.min
      const ratio =
        span > 0 ? Math.max(0, Math.min(1, (ugDl - seg.min) / span)) : 0
      const pct = seg.startPct + ratio * seg.widthPct
      return Math.max(1, Math.min(99, pct))
    }
  }
  return 99
}

const ZINC_UNIT_OPTIONS: readonly { id: ZincUnit; label: string }[] = [
  { id: 'ug_dl', label: 'µg/dL' },
  { id: 'umol_l', label: 'µmol/L' },
  { id: 'mg_l', label: 'mg/L' },
]

function formatInputForUnit(val: number, unit: ZincUnit): string {
  if (unit === 'ug_dl') return val.toFixed(1)
  if (unit === 'umol_l') return val.toFixed(2)
  return val.toFixed(3)
}

export default function ZincConverter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<ZincUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculateZinc({ value, unit }),
    [value, unit]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const error = !result.ok && 'error' in result ? result.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle:
          'For Reference Only · Cannot Replace Medical Judgment · Lab Reference Ranges Vary',
        disclaimerBody:
          'Adult serum zinc reference intervals vary by laboratory, assay method, and age (commonly ~70–120 µg/dL, or 10.71–18.35 µmol/L). Serum zinc is lowered by acute-phase inflammation, varies with fasting status and time of day, and is easily falsely elevated by sample contamination or hemolysis. A low result alone cannot diagnose zinc deficiency and must be interpreted by a physician.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          normal_95ug: '95 µg/dL (Normal)',
          normal_15umol: '15.0 µmol/L (Normal)',
          low_62ug: '62 µg/dL (Low)',
          marked_low_42ug: '42 µg/dL (Marked Low)',
          marked_high_200ug: '200 µg/dL (Marked High)',
        } as Record<ZincPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle: 'Serum Zinc Converter (µg/dL ↔ µmol/L ↔ mg/L)',
        unitLabel: 'Serum Zinc Input Unit',
        inputLabel: 'Serum Zinc (Zn) Value',
        inputHint:
          unit === 'ug_dl'
            ? `Valid range: ${MIN_ZINC_UG_DL}–${MAX_ZINC_UG_DL} µg/dL · 1 µg/dL ≈ ${ZINC_UMOL_PER_UG_DL.toFixed(3)} µmol/L = ${ZINC_MG_L_PER_UG_DL} mg/L`
            : unit === 'umol_l'
              ? `Valid range: ${MIN_ZINC_UMOL_L}–${MAX_ZINC_UMOL_L.toFixed(2)} µmol/L · 1 µmol/L = ${ZINC_UG_DL_PER_UMOL} µg/dL`
              : `Valid range: ${MIN_ZINC_MG_L}–${MAX_ZINC_MG_L.toFixed(2)} mg/L · 1 mg/L = ${ZINC_UG_DL_PER_MG_L} µg/dL ≈ ${(ZINC_UG_DL_PER_MG_L * ZINC_UMOL_PER_UG_DL).toFixed(2)} µmol/L`,
        resultsTitle: 'Converted Values & Reference Tier',
        factorLabels: {
          ug_dl: `µmol/L × ${ZINC_UG_DL_PER_UMOL}`,
          umol_l: `1 µg/dL ≈ ${ZINC_UMOL_PER_UG_DL.toFixed(3)} µmol/L`,
          mg_l: `µg/dL × ${ZINC_MG_L_PER_UG_DL}`,
        },
        spectrumTitle: 'Reference Scale (µg/dL, piecewise)',
        criticalWarningTitle: 'Markedly Abnormal Serum Zinc Alert',
        criticalWarningBody:
          'Markedly low serum zinc (< 50 µg/dL / < 7.65 µmol/L) may reflect significant zinc depletion, malabsorption, or severe acute inflammation; markedly elevated levels (> 180 µg/dL / > 27.53 µmol/L) can reflect excessive supplementation/toxicity or pre-analytical tube/hemolysis contamination. Consult a physician for clinical correlation and repeat trace-element-free testing if needed.',
        abnormalNoteTitle: 'Inflammation, Fasting & Contamination Caveat',
        abnormalNoteBody:
          'Serum zinc drops transiently during systemic inflammation/infection (check CRP/albumin), dips after meals (fasting morning draw preferred), and rises falsely if blood contacts standard rubber stoppers or red blood cells hemolyze. Serum zinc alone cannot establish zinc deficiency.',
        bands: {
          marked_low: 'Markedly Low Range (< 50.0 µg/dL)',
          low: 'Low Range (50.0–69.9 µg/dL)',
          normal: 'Within Typical Adult Reference (70.0–120.0 µg/dL)',
          mild_high: 'Mild–Moderate Elevation (120.1–180.0 µg/dL)',
          marked_high: 'Marked Elevation Range (> 180.0 µg/dL)',
        } as Record<ZincBand, string>,
        refSectionTitle: 'Common Adult Serum Zinc Reference Intervals & Tiers',
        refSectionSubtitle:
          'Typical adult reference intervals are around 70–120 µg/dL (10.71–18.35 µmol/L, 0.70–1.20 mg/L), varying across laboratories, fasting state, and analytical methods. Always compare against your lab report.',
        tableTitle: 'Adult Serum Zinc Reference & Tier Table',
        colCategory: 'Tier / Category',
        colUgDl: 'µg/dL',
        colUmol: 'µmol/L',
        colMgL: 'mg/L',
        colNote: 'Clinical Context (Reference Only)',
        rowLabels: {
          marked_low: 'Markedly Low Range',
          low: 'Low Range',
          normal: 'Typical Adult Reference',
          mild_high: 'Mild–Moderate Elevation',
          marked_high: 'Marked Elevation Range',
        } as Record<ZincBand, string>,
        rowNotes: {
          marked_low:
            'Substantially below typical adult lower limit; evaluate for malabsorption, inadequate intake, acrodermatitis/genetic causes, or marked acute-phase inflammatory redistribution.',
          low: 'Below typical adult lower limit (~70 µg/dL); may reflect mild zinc depletion, postprandial/afternoon draw, hypoalbuminemia, or acute inflammation. Cannot diagnose deficiency alone.',
          normal:
            'Typical adult morning fasting reference interval (~70–120 µg/dL; cutoffs vary by lab). Normal serum zinc does not completely exclude marginal tissue zinc depletion.',
          mild_high:
            'Mild–moderate elevation; commonly related to recent zinc supplements, trace-element contamination during collection, or mild sample hemolysis.',
          marked_high:
            'Markedly elevated; check for trace-element-free tube use and hemolysis, and evaluate for excessive zinc supplementation or zinc toxicity.',
        } as Record<ZincBand, string>,
        formulaSectionTitle: 'Conversion Basis & Clinical Caveats',
        caveats: [
          {
            title: 'Atomic-Weight Conversion Basis (Zn = 65.38 g/mol)',
            desc: `Calculated from elemental zinc atomic weight (${ZINC_ATOMIC_WEIGHT} g/mol): 1 µg/dL = 10/${ZINC_ATOMIC_WEIGHT} ≈ ${ZINC_UMOL_PER_UG_DL.toFixed(3)} µmol/L = ${ZINC_MG_L_PER_UG_DL} mg/L; conversely 1 µmol/L = ${ZINC_UG_DL_PER_UMOL} µg/dL ≈ 0.0654 mg/L, and 1 mg/L = ${ZINC_UG_DL_PER_MG_L} µg/dL.`,
          },
          {
            title: 'Inflammation & Hypoalbuminemia Effects',
            desc: 'Inflammatory cytokines redistribute circulating zinc into the liver, causing serum zinc to drop even when total body stores are adequate. Most serum zinc binds albumin, so low albumin or elevated CRP shifts levels downward.',
          },
          {
            title: 'Fasting Status & Sampling Contamination',
            desc: 'Serum zinc fluctuates with meals and diurnal rhythm (higher after overnight fasting in the morning). Conversely, non-trace-element tubes, rubber stoppers, skin contact, or hemolysis (RBCs hold ~10× more zinc) can falsely elevate results.',
          },
          {
            title: 'Cannot Diagnose Alone · Lab Ranges Vary',
            desc: 'Reference intervals vary by laboratory (~70–120 µg/dL overall). A single serum zinc test cannot definitively diagnose zinc deficiency or excess and cannot replace medical judgment.',
          },
        ],
        reportTitle: 'DevToolBox Serum Zinc Conversion Report',
        reportResultPrefix: 'Converted Serum Zinc (Zn)',
        reportBandPrefix: 'Reference Tier',
        reportBasisLine: `Conversion Basis: Zn = ${ZINC_ATOMIC_WEIGHT} g/mol, 1 µg/dL ≈ ${ZINC_UMOL_PER_UG_DL.toFixed(3)} µmol/L = ${ZINC_MG_L_PER_UG_DL} mg/L`,
        reportDisclaimer:
          'Disclaimer: Serum zinc is affected by inflammation, fasting status, and sample contamination, and cannot diagnose deficiency alone. Lab ranges vary; for reference only, cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported serum zinc unit.',
          empty_value: 'Please enter a serum zinc value.',
          invalid_value: 'Please enter a valid numeric serum zinc value.',
          non_positive_value: 'Serum zinc value must be greater than 0.',
          value_out_of_range: `Serum zinc must be between ${MIN_ZINC_UG_DL}–${MAX_ZINC_UG_DL} µg/dL (${MIN_ZINC_UMOL_L}–${MAX_ZINC_UMOL_L.toFixed(2)} µmol/L, ${MIN_ZINC_MG_L}–${MAX_ZINC_MG_L.toFixed(2)} mg/L).`,
        } as Record<ZincErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の診断に代わるものではありません・基準範囲は検査機関により異なります',
        disclaimerBody:
          '成人の血清亜鉛（Zn）の基準範囲は検査機関や測定法により異なります（一般的に約 70–120 µg/dL、10.71–18.35 µmol/L）。血清亜鉛は炎症（CRP 上昇）や低アルブミン血症で低下し、食事・日内変動や採血管・溶血によるコンタミネーションでも大きく変動します。単独で亜鉛欠乏症を確定診断することはできず、必ず医師が臨床症状とあわせて判断します。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          normal_95ug: '95 µg/dL（標準例）',
          normal_15umol: '15.0 µmol/L（標準例）',
          low_62ug: '62 µg/dL（低値例）',
          marked_low_42ug: '42 µg/dL（著明低値）',
          marked_high_200ug: '200 µg/dL（著明高値）',
        } as Record<ZincPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle: '血清亜鉛 単位換算（µg/dL ↔ µmol/L ↔ mg/L）',
        unitLabel: '血清亜鉛 入力単位',
        inputLabel: '血清亜鉛（Zn）実測値',
        inputHint:
          unit === 'ug_dl'
            ? `有効範囲: ${MIN_ZINC_UG_DL}–${MAX_ZINC_UG_DL} µg/dL · 1 µg/dL ≈ ${ZINC_UMOL_PER_UG_DL.toFixed(3)} µmol/L = ${ZINC_MG_L_PER_UG_DL} mg/L`
            : unit === 'umol_l'
              ? `有効範囲: ${MIN_ZINC_UMOL_L}–${MAX_ZINC_UMOL_L.toFixed(2)} µmol/L · 1 µmol/L = ${ZINC_UG_DL_PER_UMOL} µg/dL`
              : `有効範囲: ${MIN_ZINC_MG_L}–${MAX_ZINC_MG_L.toFixed(2)} mg/L · 1 mg/L = ${ZINC_UG_DL_PER_MG_L} µg/dL ≈ ${(ZINC_UG_DL_PER_MG_L * ZINC_UMOL_PER_UG_DL).toFixed(2)} µmol/L`,
        resultsTitle: '換算結果と参考区分',
        factorLabels: {
          ug_dl: `µmol/L × ${ZINC_UG_DL_PER_UMOL}`,
          umol_l: `1 µg/dL ≈ ${ZINC_UMOL_PER_UG_DL.toFixed(3)} µmol/L`,
          mg_l: `µg/dL × ${ZINC_MG_L_PER_UG_DL}`,
        },
        spectrumTitle: '参考スケール (µg/dL・区間分割)',
        criticalWarningTitle: '著明な血清亜鉛異常に関する注意',
        criticalWarningBody:
          '著明な低値（< 50 µg/dL / < 7.65 µmol/L）は高度な亜鉛欠乏、吸収障害、または急性炎症反応などを示唆することがあり、著明な高値（> 180 µg/dL / > 27.53 µmol/L）は過剰摂取のほか採血管のゴム栓汚染・溶血などの前分析誤差も考慮されます。医師にご相談ください。',
        abnormalNoteTitle: '炎症・空腹状態・検体汚染に関する注意',
        abnormalNoteBody:
          '血清亜鉛は炎症（CRP 上昇）で一過性に低下し、食後や午後に低下しやすく、逆に一般採血管・溶血による亜鉛混入で偽高値を示すことがあります。血清亜鉛単独で欠乏症は確定できません。',
        bands: {
          marked_low: '著明低値域（< 50.0 µg/dL）',
          low: '低値域（50.0–69.9 µg/dL）',
          normal: '一般的な成人参考範囲内（70.0–120.0 µg/dL）',
          mild_high: '軽〜中等度高値域（120.1–180.0 µg/dL）',
          marked_high: '著明高値域（> 180.0 µg/dL）',
        } as Record<ZincBand, string>,
        refSectionTitle: '成人 血清亜鉛の一般的な参考範囲と区分',
        refSectionSubtitle:
          '一般的な成人基準範囲の目安は約 70–120 µg/dL（10.71–18.35 µmol/L、0.70–1.20 mg/L）ですが、検査機関・空腹状態・測定法により異なります。検査報告書の基準値をご確認ください。',
        tableTitle: '成人 血清亜鉛 参考範囲・区分対照表',
        colCategory: '参考区分',
        colUgDl: 'µg/dL',
        colUmol: 'µmol/L',
        colMgL: 'mg/L',
        colNote: '補足説明（参考用）',
        rowLabels: {
          marked_low: '著明低値域',
          low: '低値域',
          normal: '成人 一般参考範囲',
          mild_high: '軽〜中等度高値域',
          marked_high: '著明高値域',
        } as Record<ZincBand, string>,
        rowNotes: {
          marked_low:
            '下限を大きく下回る区分です。吸収不良、摂取不足、重症炎症に伴う再分布などが考えられ、臨床症状やアルブミン・CRP とあわせた評価が必要です。',
          low: '一般的な成人下限（約 70 µg/dL）より低値です。軽度不足のほか食後・午後採血、低アルブミン血症、炎症の影響で低下することがあり、単独で確定診断はできません。',
          normal:
            '成人早朝空腹時の一般的な参考範囲（約 70.0–120.0 µg/dL、施設差あり）。基準範囲内でも軽度の組織内亜鉛不足を完全には否定できません。',
          mild_high:
            '軽〜中等度の上昇域です。亜鉛サプリメントの内服、採血時の微量混入、軽度溶血などでみられることがあります。',
          marked_high:
            '著明な高値域です。専用微量元素採血管の使用有無・溶血を確認し、亜鉛過剰摂取や中毒の可能性について医師の診察を受けてください。',
        } as Record<ZincBand, string>,
        formulaSectionTitle: '換算係数口径と臨床上の注意点',
        caveats: [
          {
            title: '亜鉛原子量（Zn = 65.38 g/mol）に基づく換算口径',
            desc: `亜鉛原子量 ${ZINC_ATOMIC_WEIGHT} g/mol より、1 µg/dL = 10/${ZINC_ATOMIC_WEIGHT} ≈ ${ZINC_UMOL_PER_UG_DL.toFixed(3)} µmol/L = ${ZINC_MG_L_PER_UG_DL} mg/L、1 µmol/L = ${ZINC_UG_DL_PER_UMOL} µg/dL ≈ 0.0654 mg/L、1 mg/L = ${ZINC_UG_DL_PER_MG_L} µg/dL となります。`,
          },
          {
            title: '炎症反応・低アルブミン血症による影響',
            desc: '感染や急性炎症があるとサイトカインにより血中亜鉛が肝臓へ移行し、体内の亜鉛総量が十分でも血清亜鉛が低下します。また大部分がアルブミンと結合しているため低アルブミンでも低値になります。',
          },
          {
            title: '空腹状態と採血コンタミネーション',
            desc: '食後や午後は日内・食事変動により血清亜鉛が低下しやすいため、通常は早朝空腹時採血が推奨されます。逆に通常ゴム栓や溶血（赤血球内濃度は血漿の約 10 倍）で偽高値になりやすい指標です。',
          },
          {
            title: '単独診断不可・検査機関による基準範囲の差',
            desc: '基準範囲は検査機関により異なります（概ね 70–120 µg/dL）。血清亜鉛のみで亜鉛欠乏や過剰を確定することはできず、本ツールの結果は医師の判断に代わるものではありません。',
          },
        ],
        reportTitle: 'DevToolBox 血清亜鉛単位換算レポート',
        reportResultPrefix: '換算結果（血清亜鉛 Zn）',
        reportBandPrefix: '参考区分',
        reportBasisLine: `換算係数口径: Zn = ${ZINC_ATOMIC_WEIGHT} g/mol、1 µg/dL ≈ ${ZINC_UMOL_PER_UG_DL.toFixed(3)} µmol/L = ${ZINC_MG_L_PER_UG_DL} mg/L`,
        reportDisclaimer:
          '免責事項: 血清亜鉛は炎症・空腹状態・採血汚染の影響を受け、単独では診断できません。基準範囲は検査機関により異なり、医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応の血清亜鉛単位です。',
          empty_value: '血清亜鉛の値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_ZINC_UG_DL}–${MAX_ZINC_UG_DL} µg/dL（${MIN_ZINC_UMOL_L}–${MAX_ZINC_UMOL_L.toFixed(2)} µmol/L、${MIN_ZINC_MG_L}–${MAX_ZINC_MG_L.toFixed(2)} mg/L）です。`,
        } as Record<ZincErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 参考区间因实验室而异',
      disclaimerBody:
        '成人血清锌（Zn）参考区间因医院实验室与检测方法而异（常见约为 70–120 µg/dL，即 10.71–18.35 µmol/L）。血清锌易受急性期炎症（如 CRP 升高）、低白蛋白血症、进食/空腹状态及采样污染/溶血影响，单项结果不能单独确诊锌缺乏或锌过量，必须由医生结合临床与相关指标综合判断。',
      presetsLabel: '快捷预设',
      presetNames: {
        normal_95ug: '95 µg/dL（常见正常）',
        normal_15umol: '15.0 µmol/L（常见正常）',
        low_62ug: '62 µg/dL（偏低示例）',
        marked_low_42ug: '42 µg/dL（显著偏低）',
        marked_high_200ug: '200 µg/dL（显著偏高）',
      } as Record<ZincPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle: '血清锌三单位双向换算（µg/dL ↔ µmol/L ↔ mg/L）',
      unitLabel: '血清锌输入单位',
      inputLabel: '血清锌（Zn）实测值',
      inputHint:
        unit === 'ug_dl'
          ? `有效范围：${MIN_ZINC_UG_DL}–${MAX_ZINC_UG_DL} µg/dL · 1 µg/dL ≈ ${ZINC_UMOL_PER_UG_DL.toFixed(3)} µmol/L = ${ZINC_MG_L_PER_UG_DL} mg/L`
          : unit === 'umol_l'
            ? `有效范围：${MIN_ZINC_UMOL_L}–${MAX_ZINC_UMOL_L.toFixed(2)} µmol/L · 1 µmol/L = ${ZINC_UG_DL_PER_UMOL} µg/dL`
            : `有效范围：${MIN_ZINC_MG_L}–${MAX_ZINC_MG_L.toFixed(2)} mg/L · 1 mg/L = ${ZINC_UG_DL_PER_MG_L} µg/dL ≈ ${(ZINC_UG_DL_PER_MG_L * ZINC_UMOL_PER_UG_DL).toFixed(2)} µmol/L`,
      resultsTitle: '换算结果与参考区间定位',
      factorLabels: {
        ug_dl: `µmol/L × ${ZINC_UG_DL_PER_UMOL}`,
        umol_l: `1 µg/dL ≈ ${ZINC_UMOL_PER_UG_DL.toFixed(3)} µmol/L`,
        mg_l: `µg/dL × ${ZINC_MG_L_PER_UG_DL}`,
      },
      spectrumTitle: '参考刻度 (µg/dL·分段刻度)',
      criticalWarningTitle: '显著异常血清锌提示',
      criticalWarningBody:
        '显著偏低（< 50 µg/dL 或 < 7.65 µmol/L）需警惕明显锌缺乏、消化吸收障碍或严重急性炎症反应；显著偏高（> 180 µg/dL 或 > 27.53 µmol/L）除过量补锌外，还常见于普通采血管胶塞污染或标本溶血假性升高，建议由医生评估并在必要时使用无微量元素污染专管复查。',
      abnormalNoteTitle: '炎症、空腹状态与采样污染提示',
      abnormalNoteBody:
        '血清锌受多重因素影响：急性炎症/感染（CRP 升高）或低白蛋白血症会使其一过性降低；餐后与下午采血数值往往低于晨起空腹；而普通胶塞采血管、皮肤接触或溶血则极易导致假性升高。血清锌不能单独用于确诊锌缺乏。',
      bands: {
        marked_low: '显著偏低参考区间（< 50.0 µg/dL）',
        low: '偏低参考区间（50.0–69.9 µg/dL）',
        normal: '成人常见参考区间（70.0–120.0 µg/dL）',
        mild_high: '轻中度偏高参考区间（120.1–180.0 µg/dL）',
        marked_high: '显著偏高参考区间（> 180.0 µg/dL）',
      } as Record<ZincBand, string>,
      refSectionTitle: '成人血清锌常见参考区间分级与对照表',
      refSectionSubtitle:
        '成人常见血清锌参考区间约为 70–120 µg/dL（10.71–18.35 µmol/L，0.70–1.20 mg/L），因实验室检测方法与采血条件而异，请以化验单参考区间为准并咨询医生。',
      tableTitle: '成人血清锌常见参考分级对照表',
      colCategory: '参考分级',
      colUgDl: 'µg/dL',
      colUmol: 'µmol/L',
      colMgL: 'mg/L',
      colNote: '临床提示（仅供参考）',
      rowLabels: {
        marked_low: '显著偏低区间',
        low: '偏低区间',
        normal: '成人常见正常区间',
        mild_high: '轻中度偏高区间',
        marked_high: '显著偏高区间',
      } as Record<ZincBand, string>,
      rowNotes: {
        marked_low:
          '明显低于常规下限，常见于明显摄入不足、慢性腹泻/吸收不良、遗传性锌吸收障碍或严重急性炎症反应；须结合症状、白蛋白及 CRP 评估。',
        low: '低于常见参考下限（约 70 µg/dL），可能与轻度锌不足、非空腹/下午采血、低白蛋白或炎症急性期相关，不能单独据此确诊锌缺乏。',
        normal:
          '成人晨起空腹常见参考区间（约 70.0–120.0 µg/dL，因实验室而异）。注意：血清锌处于正常范围也不能完全排除轻度组织锌储备不足。',
        mild_high:
          '轻中度偏高，常见于近期服用含锌补剂、采样管微量污染或标本轻度溶血等情况。',
        marked_high:
          '显著升高区间，应先核查是否使用专用无微量元素采血管及是否存在溶血，并排查过量补锌或锌中毒风险，建议咨询医生。',
      } as Record<ZincBand, string>,
      formulaSectionTitle: '换算系数口径与临床注意事项',
      caveats: [
        {
          title: '基于锌原子量（Zn = 65.38 g/mol）的换算口径',
          desc: `按元素锌标准原子量 ${ZINC_ATOMIC_WEIGHT} g/mol 计算：1 µg/dL = 10/${ZINC_ATOMIC_WEIGHT} ≈ ${ZINC_UMOL_PER_UG_DL.toFixed(3)} µmol/L = ${ZINC_MG_L_PER_UG_DL} mg/L；反向 1 µmol/L = ${ZINC_UG_DL_PER_UMOL} µg/dL ≈ 0.0654 mg/L，1 mg/L = ${ZINC_UG_DL_PER_MG_L} µg/dL。`,
        },
        {
          title: '炎症与低白蛋白会使血清锌假性偏低',
          desc: '感染、创伤或慢性炎症期间，炎性因子促使血液中的锌向肝脏转移，即使体内总锌并不缺乏，血清锌也会下降；同时血清锌主要与白蛋白结合，低白蛋白血症时检测值同样偏低。',
        },
        {
          title: '空腹状态与采样污染/溶血高度敏感',
          desc: '进食与昼夜节律会影响血清锌（晨起空腹较高，餐后或下午可下降），临床通常建议晨起空腹采血；而普通采血管胶塞、环境灰尘或红细胞溶血（红细胞锌浓度约为血浆的 10 倍）会导致显著假性升高。',
        },
        {
          title: '不能单独确诊锌缺乏 · 实验室区间有差异',
          desc: '不同医院实验室参考区间存在差异（常见约 70–120 µg/dL）。单项血清锌数值不能作为确诊锌缺乏或自行大剂量补锌的依据，仅供参考，不能替代医生判断。',
        },
      ],
      reportTitle: 'DevToolBox 血清锌单位换算报告',
      reportResultPrefix: '血清锌换算结果（Zn）',
      reportBandPrefix: '参考区间定位',
      reportBasisLine: `换算系数口径：锌原子量 Zn = ${ZINC_ATOMIC_WEIGHT} g/mol，1 µg/dL ≈ ${ZINC_UMOL_PER_UG_DL.toFixed(3)} µmol/L = ${ZINC_MG_L_PER_UG_DL} mg/L`,
      reportDisclaimer:
        '免责声明：血清锌受炎症、空腹状态与采样污染影响，不能单独确诊锌缺乏；参考区间因实验室而异，仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的血清锌单位。',
        empty_value: '请输入血清锌数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '血清锌数值必须大于 0。',
        value_out_of_range: `请输入有效血清锌范围：${MIN_ZINC_UG_DL}–${MAX_ZINC_UG_DL} µg/dL（${MIN_ZINC_UMOL_L}–${MAX_ZINC_UMOL_L.toFixed(2)} µmol/L，${MIN_ZINC_MG_L}–${MAX_ZINC_MG_L.toFixed(2)} mg/L）。`,
      } as Record<ZincErrorCode, string>,
    }
  }, [language, unit])

  const handleUnitSwitch = (nextUnit: ZincUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertZinc(parsed, unit, nextUnit)
      setValue(formatInputForUnit(converted, nextUnit))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: ZincPreset) => {
    setUnit(preset.unit)
    setValue(preset.value)
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
  }

  const gaugePct = useMemo(() => {
    if (!data) return 0
    return computeGaugePct(data.rawUgDl)
  }, [data])

  const reportText = useMemo(() => {
    if (!data) return ''
    return [
      ui.reportTitle,
      '------------------------------',
      `${ui.reportResultPrefix}:`,
      `  µg/dL:  ${data.ugDl.toFixed(1)} µg/dL`,
      `  µmol/L: ${data.umolL.toFixed(2)} µmol/L`,
      `  mg/L:   ${data.mgL.toFixed(3)} mg/L`,
      `${ui.reportBandPrefix}: ${ui.bands[data.band]}`,
      ui.reportBasisLine,
      '------------------------------',
      ui.reportDisclaimer,
    ].join('\n')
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
              <div className="grid grid-cols-3 gap-2">
                {ZINC_UNIT_OPTIONS.map(opt => (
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
                htmlFor="zinc-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="zinc-value-input"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {ZINC_UNIT_OPTIONS.find(u => u.id === unit)?.label}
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
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div
                    className={`rounded-xl border p-3.5 ${
                      unit === 'ug_dl'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      µg/dL
                    </div>
                    <div className="mt-1 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.ugDl.toFixed(1)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.ug_dl}
                    </div>
                  </div>

                  <div
                    className={`rounded-xl border p-3.5 ${
                      unit === 'umol_l'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      µmol/L
                    </div>
                    <div className="mt-1 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.umolL.toFixed(2)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.umol_l}
                    </div>
                  </div>

                  <div
                    className={`rounded-xl border p-3.5 ${
                      unit === 'mg_l'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      mg/L
                    </div>
                    <div className="mt-1 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.mgL.toFixed(3)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.mg_l}
                    </div>
                  </div>
                </div>

                {/* Spectrum Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                    <span>{ui.spectrumTitle}</span>
                    <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                      {data.ugDl.toFixed(1)} µg/dL ({data.umolL.toFixed(2)}{' '}
                      µmol/L · {data.mgL.toFixed(3)} mg/L)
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

                {/* Contextual Clinical Alerts */}
                {data.isCriticalRisk && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/35 p-3 text-xs text-rose-800 dark:text-rose-200">
                    <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <div className="font-semibold">
                        {ui.criticalWarningTitle}
                      </div>
                      <p className="leading-relaxed">
                        {ui.criticalWarningBody}
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/25 p-3 text-xs text-amber-800 dark:text-amber-200">
                  <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <div className="font-semibold">{ui.abnormalNoteTitle}</div>
                    <p className="leading-relaxed">{ui.abnormalNoteBody}</p>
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
                    <th className="py-2 pr-3 font-medium">{ui.colUgDl}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colUmol}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colMgL}</th>
                    <th className="py-2 font-medium">{ui.colNote}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                  {ZINC_REFERENCE_RANGES.map(row => {
                    const activeBand = data?.band
                    return (
                      <tr
                        key={row.id}
                        className={
                          activeBand === row.band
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
                          {row.ugDlRange}
                        </td>
                        <td className="py-2.5 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                          {row.umolLRange}
                        </td>
                        <td className="py-2.5 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                          {row.mgLRange}
                        </td>
                        <td className="py-2.5 text-xs text-gray-600 dark:text-gray-400">
                          {ui.rowNotes[row.band]}
                        </td>
                      </tr>
                    )
                  })}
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
