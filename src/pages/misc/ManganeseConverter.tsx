import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  MAX_MANGANESE_UG_DL,
  MAX_MANGANESE_UG_L,
  MAX_MANGANESE_UMOL_L,
  MIN_MANGANESE_UG_DL,
  MIN_MANGANESE_UG_L,
  MIN_MANGANESE_UMOL_L,
  MANGANESE_ATOMIC_WEIGHT,
  MANGANESE_MARKED_LOW_MAX_UG_L,
  MANGANESE_MILD_HIGH_MAX_UG_L,
  MANGANESE_NORMAL_HIGH_UG_L,
  MANGANESE_NORMAL_LOW_UG_L,
  MANGANESE_REFERENCE_RANGES,
  MANGANESE_UG_DL_PER_UG_L,
  MANGANESE_UG_L_PER_UG_DL,
  MANGANESE_UG_L_PER_UMOL,
  MANGANESE_UMOL_PER_UG_DL,
  MANGANESE_UMOL_PER_UG_L,
  convertManganese,
  parseAndCalculateManganese,
  type ManganeseBand,
  type ManganeseErrorCode,
  type ManganeseUnit,
} from '../../lib/manganeseConverter'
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

interface ManganesePreset {
  id:
    | 'normal_9_5ug_l'
    | 'normal_0_18umol'
    | 'normal_0_95ug_dl'
    | 'low_3ug_l'
    | 'mild_high_22ug_l'
    | 'marked_high_45ug_l'
  unit: ManganeseUnit
  value: string
}

const PRESETS: readonly ManganesePreset[] = [
  { id: 'normal_9_5ug_l', unit: 'ug_l', value: '9.5' },
  { id: 'normal_0_18umol', unit: 'umol_l', value: '0.18' },
  { id: 'normal_0_95ug_dl', unit: 'ug_dl', value: '0.95' },
  { id: 'low_3ug_l', unit: 'ug_l', value: '3.0' },
  { id: 'mild_high_22ug_l', unit: 'ug_l', value: '22' },
  { id: 'marked_high_45ug_l', unit: 'ug_l', value: '45' },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAND_BADGE_COLORS: Record<ManganeseBand, string> = {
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
  band: ManganeseBand
  min: number
  max: number
  startPct: number
  widthPct: number
  color: string
  title: string
}

const SPECTRUM_MAX_DISPLAY_UG_L = 50

const SPECTRUM_SEGMENTS: readonly SpectrumSegment[] = [
  {
    band: 'marked_low',
    min: MIN_MANGANESE_UG_L,
    max: MANGANESE_MARKED_LOW_MAX_UG_L,
    startPct: 0,
    widthPct: 12,
    color: 'bg-indigo-500',
    title: '< 2.0 µg/L',
  },
  {
    band: 'low',
    min: MANGANESE_MARKED_LOW_MAX_UG_L,
    max: MANGANESE_NORMAL_LOW_UG_L,
    startPct: 12,
    widthPct: 14,
    color: 'bg-sky-400',
    title: '2.0 – 3.9 µg/L',
  },
  {
    band: 'normal',
    min: MANGANESE_NORMAL_LOW_UG_L,
    max: MANGANESE_NORMAL_HIGH_UG_L,
    startPct: 26,
    widthPct: 36,
    color: 'bg-emerald-500',
    title: '4.0 – 15.0 µg/L',
  },
  {
    band: 'mild_high',
    min: MANGANESE_NORMAL_HIGH_UG_L,
    max: MANGANESE_MILD_HIGH_MAX_UG_L,
    startPct: 62,
    widthPct: 20,
    color: 'bg-amber-400',
    title: '15.1 – 30.0 µg/L',
  },
  {
    band: 'marked_high',
    min: MANGANESE_MILD_HIGH_MAX_UG_L,
    max: SPECTRUM_MAX_DISPLAY_UG_L,
    startPct: 82,
    widthPct: 18,
    color: 'bg-rose-600',
    title: '> 30.0 µg/L',
  },
] as const

const SPECTRUM_TICKS: readonly { pct: number; label: string }[] = [
  { pct: 0, label: '0.5' },
  { pct: 12, label: '2' },
  { pct: 26, label: '4' },
  { pct: 62, label: '15' },
  { pct: 82, label: '30' },
  { pct: 100, label: '50+' },
]

function computeGaugePct(ugL: number): number {
  for (const seg of SPECTRUM_SEGMENTS) {
    if (ugL <= seg.max + 1e-9 || seg.band === 'marked_high') {
      const span = seg.max - seg.min
      const ratio =
        span > 0 ? Math.max(0, Math.min(1, (ugL - seg.min) / span)) : 0
      const pct = seg.startPct + ratio * seg.widthPct
      return Math.max(1, Math.min(99, pct))
    }
  }
  return 99
}

const MANGANESE_UNIT_OPTIONS: readonly { id: ManganeseUnit; label: string }[] =
  [
    { id: 'ug_l', label: 'µg/L' },
    { id: 'ug_dl', label: 'µg/dL' },
    { id: 'umol_l', label: 'µmol/L' },
  ]

function formatInputForUnit(val: number, unit: ManganeseUnit): string {
  if (unit === 'ug_l') return val.toFixed(1)
  if (unit === 'ug_dl') return val.toFixed(2)
  return val.toFixed(4)
}

export default function ManganeseConverter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<ManganeseUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculateManganese({ value, unit }),
    [value, unit]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const error = !result.ok && 'error' in result ? result.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle:
          'For Reference Only · Cannot Replace Medical Judgment · Whole Blood vs. Serum Intervals Must Not Be Mixed',
        disclaimerBody:
          'This tool uses whole blood manganese (Mn) reference intervals (commonly ~4–15 µg/L, 0.40–1.50 µg/dL, or 0.0728–0.2730 µmol/L). Serum/plasma manganese reference intervals are much lower (~0.4–1.5 µg/L) and must NEVER be interchanged with whole blood values. Reference intervals vary by laboratory and specimen type. Manganese is mainly excreted via bile; occupational exposure and parenteral nutrition are common causes of elevation. Interpretation must incorporate exposure history and physician evaluation.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          normal_9_5ug_l: '9.5 µg/L (Typical)',
          normal_0_18umol: '0.18 µmol/L (Typical)',
          normal_0_95ug_dl: '0.95 µg/dL (Typical)',
          low_3ug_l: '3.0 µg/L (Low)',
          mild_high_22ug_l: '22 µg/L (Mild High)',
          marked_high_45ug_l: '45 µg/L (Marked High)',
        } as Record<ManganesePreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle: 'Whole Blood Manganese Converter (µg/L ↔ µg/dL ↔ µmol/L)',
        unitLabel: 'Whole Blood Manganese Input Unit',
        inputLabel: 'Whole Blood Manganese (Mn) Value',
        inputHint:
          unit === 'ug_l'
            ? `Valid range: ${MIN_MANGANESE_UG_L}–${MAX_MANGANESE_UG_L} µg/L · 1 µg/L = ${MANGANESE_UG_DL_PER_UG_L} µg/dL ≈ ${MANGANESE_UMOL_PER_UG_L.toFixed(5)} µmol/L`
            : unit === 'ug_dl'
              ? `Valid range: ${MIN_MANGANESE_UG_DL}–${MAX_MANGANESE_UG_DL} µg/dL · 1 µg/dL = ${MANGANESE_UG_L_PER_UG_DL} µg/L ≈ ${MANGANESE_UMOL_PER_UG_DL.toFixed(4)} µmol/L`
              : `Valid range: ${MIN_MANGANESE_UMOL_L}–${MAX_MANGANESE_UMOL_L.toFixed(3)} µmol/L · 1 µmol/L = ${MANGANESE_UG_L_PER_UMOL} µg/L = ${(MANGANESE_UG_L_PER_UMOL * MANGANESE_UG_DL_PER_UG_L).toFixed(4)} µg/dL`,
        resultsTitle: 'Converted Values & Whole Blood Reference Tier',
        factorLabels: {
          ug_l: `µmol/L × ${MANGANESE_UG_L_PER_UMOL}`,
          ug_dl: `µg/L × ${MANGANESE_UG_DL_PER_UG_L}`,
          umol_l: `1 µg/L ≈ ${MANGANESE_UMOL_PER_UG_L.toFixed(5)} µmol/L`,
        },
        spectrumTitle: 'Whole Blood Reference Scale (µg/L, piecewise)',
        criticalWarningTitle: 'Markedly Abnormal Whole Blood Manganese Alert',
        criticalWarningBody:
          'Markedly elevated whole blood manganese (> 30 µg/L / > 0.5461 µmol/L) may reflect occupational inhalation exposure (welding fumes, smelting, mining, battery plants), parenteral nutrition (TPN) overload, impaired biliary excretion (cholestatic liver disease), contaminated water, or specimen contamination; prolonged high exposure risks neurotoxicity. Markedly low levels (< 2 µg/L) are uncommon. Consult a physician with full exposure history.',
        abnormalNoteTitle:
          'Specimen Type (Whole Blood vs. Serum), Biliary Excretion & Exposure History',
        abnormalNoteBody:
          'Whole blood manganese reflects erythrocyte + plasma pools (~4–15 µg/L) and cannot be compared against serum/plasma reference ranges (~0.4–1.5 µg/L). Because Mn is cleared predominantly via bile rather than urine, cholestasis, occupational exposure, and parenteral nutrition are key contributors to elevation. Always interpret alongside exposure history and lab-specific intervals.',
        bands: {
          marked_low: 'Markedly Low Range (< 2.0 µg/L)',
          low: 'Low Range (2.0–3.9 µg/L)',
          normal: 'Common Whole Blood Reference (4.0–15.0 µg/L)',
          mild_high: 'Mild–Moderate Elevation (15.1–30.0 µg/L)',
          marked_high: 'Marked Elevation Range (> 30.0 µg/L)',
        } as Record<ManganeseBand, string>,
        refSectionTitle:
          'Whole Blood Manganese Reference Tiers & Table (Distinct from Serum)',
        refSectionSubtitle:
          'Commonly cited adult whole blood manganese reference range is ~4–15 µg/L (0.40–1.50 µg/dL, 0.0728–0.2730 µmol/L), whereas serum/plasma manganese is roughly 10× lower (~0.4–1.5 µg/L). Ranges vary by laboratory and specimen type—never mix whole blood and serum intervals.',
        tableTitle: 'Adult Whole Blood Manganese Reference & Tier Table',
        colCategory: 'Tier / Category',
        colUgL: 'µg/L',
        colUgDl: 'µg/dL',
        colUmol: 'µmol/L',
        colNote: 'Clinical Context (Reference Only)',
        rowLabels: {
          marked_low: 'Markedly Low Range',
          low: 'Low Range',
          normal: 'Common Whole Blood Reference',
          mild_high: 'Mild–Moderate Elevation',
          marked_high: 'Marked Elevation Range',
        } as Record<ManganeseBand, string>,
        rowNotes: {
          marked_low:
            'Substantially below ~4 µg/L (whole blood); rare clinically and may reflect severe malabsorption, unsupplemented long-term TPN, or analytical factors. Verify specimen type and consult a clinician.',
          low: 'Slightly below typical ~4 µg/L whole blood lower bound (note: if the sample is serum/plasma rather than whole blood, this range may actually be elevated for serum!).',
          normal:
            'Commonly cited adult whole blood reference interval (~4.0–15.0 µg/L; varies by lab and assay). Do NOT apply to serum/plasma specimens.',
          mild_high:
            'Mild–moderate whole blood elevation; evaluate occupational exposure (welding/mining), parenteral nutrition Mn content, cholestatic liver/biliary dysfunction, iron deficiency (increases Mn uptake), or tube contamination.',
          marked_high:
            'Marked whole blood elevation (> 30 µg/L); strongly warrants reviewing occupational/environmental exposure history, TPN dosing, hepatobiliary function, and neurological symptoms with a physician.',
        } as Record<ManganeseBand, string>,
        formulaSectionTitle: 'Conversion Basis & Clinical Caveats',
        caveats: [
          {
            title: 'Atomic-Weight Conversion Basis (Mn = 54.938 g/mol)',
            desc: `Calculated from elemental manganese atomic weight (${MANGANESE_ATOMIC_WEIGHT} g/mol): 1 µg/L = 1/${MANGANESE_ATOMIC_WEIGHT} ≈ ${MANGANESE_UMOL_PER_UG_L.toFixed(5)} µmol/L (≈ 0.01820 µmol/L), 1 µg/dL = ${MANGANESE_UG_L_PER_UG_DL} µg/L ≈ ${MANGANESE_UMOL_PER_UG_DL.toFixed(4)} µmol/L (≈ 0.1820 µmol/L); conversely 1 µmol/L = ${MANGANESE_UG_L_PER_UMOL} µg/L = ${(MANGANESE_UG_L_PER_UMOL * MANGANESE_UG_DL_PER_UG_L).toFixed(4)} µg/dL.`,
          },
          {
            title: 'Whole Blood vs. Serum Intervals Cannot Be Mixed',
            desc: 'Most circulating manganese is bound inside red blood cells, making whole blood Mn (~4–15 µg/L) roughly 10-fold higher than serum/plasma Mn (~0.4–1.5 µg/L). While unit conversion math is identical, reference ranges are strictly specimen-specific.',
          },
          {
            title: 'Biliary Excretion, Occupational Exposure & Parenteral Nutrition',
            desc: 'Manganese is excreted predominantly via bile into feces rather than urine. Elevated levels commonly arise from welding/smelting/mining exposure, parenteral nutrition (TPN) trace-element overload, hepatobiliary cholestasis, or iron deficiency enhancing Mn absorption.',
          },
          {
            title: 'Exposure History & Lab Intervals · Cannot Replace Medical Judgment',
            desc: 'Interpreting blood manganese requires occupational/dietary/TPN exposure history, trace-element-free sampling verification, and liver evaluation. Reference intervals vary by lab; this tool is for reference only and cannot replace medical judgment.',
          },
        ],
        reportTitle: 'DevToolBox Whole Blood Manganese Conversion Report',
        reportResultPrefix: 'Converted Whole Blood Manganese (Mn)',
        reportBandPrefix: 'Whole Blood Reference Tier',
        reportBasisLine: `Conversion Basis: Mn = ${MANGANESE_ATOMIC_WEIGHT} g/mol, 1 µg/L ≈ 0.01820 µmol/L, 1 µg/dL = 10 µg/L ≈ 0.1820 µmol/L`,
        reportDisclaimer:
          'Disclaimer: Reference intervals vary by lab and specimen type (whole blood ~4–15 µg/L vs. serum ~0.4–1.5 µg/L; do not mix). Mn is mainly excreted via bile; occupational exposure and parenteral nutrition are common causes of elevation. Interpret with exposure history; for reference only, cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported manganese unit.',
          empty_value: 'Please enter a manganese value.',
          invalid_value: 'Please enter a valid numeric manganese value.',
          non_positive_value: 'Manganese value must be greater than 0.',
          value_out_of_range: `Manganese must be between ${MIN_MANGANESE_UG_L}–${MAX_MANGANESE_UG_L} µg/L (${MIN_MANGANESE_UG_DL}–${MAX_MANGANESE_UG_DL} µg/dL, ${MIN_MANGANESE_UMOL_L}–${MAX_MANGANESE_UMOL_L.toFixed(3)} µmol/L).`,
        } as Record<ManganeseErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の判断に代わるものではありません・全血と血清の基準範囲は混用厳禁',
        disclaimerBody:
          '本ツールは全血マンガン（Mn）の一般的な参考範囲（約 4–15 µg/L、0.40–1.50 µg/dL、0.0728–0.2730 µmol/L）を対象としています。血清/血漿マンガン（約 0.4–1.5 µg/L）とは基準範囲が大きく異なるため絶対に混用しないでください。基準範囲は検査機関と検体種別により異なります。マンガンは主に胆汁から排泄され、職業曝露や静脈栄養（TPN）が高値の主な原因となります。解釈には必ず曝露歴の確認と医師の評価が必要です。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          normal_9_5ug_l: '9.5 µg/L（全血標準例）',
          normal_0_18umol: '0.18 µmol/L（全血標準例）',
          normal_0_95ug_dl: '0.95 µg/dL（全血標準例）',
          low_3ug_l: '3.0 µg/L（低値例）',
          mild_high_22ug_l: '22 µg/L（軽度高値例）',
          marked_high_45ug_l: '45 µg/L（著明高値）',
        } as Record<ManganesePreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle: '全血マンガン 単位換算（µg/L ↔ µg/dL ↔ µmol/L）',
        unitLabel: '全血マンガン 入力単位',
        inputLabel: '全血マンガン（Mn）実測値',
        inputHint:
          unit === 'ug_l'
            ? `有効範囲: ${MIN_MANGANESE_UG_L}–${MAX_MANGANESE_UG_L} µg/L · 1 µg/L = ${MANGANESE_UG_DL_PER_UG_L} µg/dL ≈ ${MANGANESE_UMOL_PER_UG_L.toFixed(5)} µmol/L`
            : unit === 'ug_dl'
              ? `有効範囲: ${MIN_MANGANESE_UG_DL}–${MAX_MANGANESE_UG_DL} µg/dL · 1 µg/dL = ${MANGANESE_UG_L_PER_UG_DL} µg/L ≈ ${MANGANESE_UMOL_PER_UG_DL.toFixed(4)} µmol/L`
              : `有効範囲: ${MIN_MANGANESE_UMOL_L}–${MAX_MANGANESE_UMOL_L.toFixed(3)} µmol/L · 1 µmol/L = ${MANGANESE_UG_L_PER_UMOL} µg/L = ${(MANGANESE_UG_L_PER_UMOL * MANGANESE_UG_DL_PER_UG_L).toFixed(4)} µg/dL`,
        resultsTitle: '換算結果と全血参考区分',
        factorLabels: {
          ug_l: `µmol/L × ${MANGANESE_UG_L_PER_UMOL}`,
          ug_dl: `µg/L × ${MANGANESE_UG_DL_PER_UG_L}`,
          umol_l: `1 µg/L ≈ ${MANGANESE_UMOL_PER_UG_L.toFixed(5)} µmol/L`,
        },
        spectrumTitle: '全血マンガン 参考スケール (µg/L・区間分割)',
        criticalWarningTitle: '著明な全血マンガン異常に関する注意',
        criticalWarningBody:
          '全血マンガンの著明高値（> 30 µg/L / > 0.5461 µmol/L）は、溶接ヒューム・精錬・鉱山・電池製造などの職業曝露、高カロリー輸液/中心静脈栄養（TPN）による過剰投与、胆汁排泄障害（胆汁うっ滞性肝疾患）、汚染水摂取、採血器具の汚染などでみられます。長期の高曝露は神経毒性のリスクがあるため、曝露歴を含めて医師へご相談ください。',
        abnormalNoteTitle:
          '検体種別（全血 vs 血清）・胆汁排泄・曝露歴の注意点',
        abnormalNoteBody:
          'マンガンは赤血球内に多く分布するため、全血（約 4–15 µg/L）と血清/血漿（約 0.4–1.5 µg/L）の基準範囲は混用できません。また主に胆汁排泄を受けるため、職業曝露・静脈栄養・肝胆道疾患とあわせて曝露歴を踏まえ評価する必要があります。',
        bands: {
          marked_low: '著明低値域（< 2.0 µg/L）',
          low: '低値域（2.0–3.9 µg/L）',
          normal: '全血 一般参考範囲内（4.0–15.0 µg/L）',
          mild_high: '軽〜中等度高値域（15.1–30.0 µg/L）',
          marked_high: '著明高値域（> 30.0 µg/L）',
        } as Record<ManganeseBand, string>,
        refSectionTitle: '成人 全血マンガンの一般的な参考範囲と区分（血清とは別基準）',
        refSectionSubtitle:
          '成人の全血マンガン参考範囲の目安は約 4–15 µg/L（0.40–1.50 µg/dL、0.0728–0.2730 µmol/L）ですが、血清/血漿マンガンは約 0.4–1.5 µg/L と約10倍低値です。検査機関・検体種別により異なるため必ず報告書の基準範囲をご確認ください。',
        tableTitle: '成人 全血マンガン 参考範囲・区分対照表',
        colCategory: '参考区分',
        colUgL: 'µg/L',
        colUgDl: 'µg/dL',
        colUmol: 'µmol/L',
        colNote: '補足説明（参考用）',
        rowLabels: {
          marked_low: '著明低値域',
          low: '低値域',
          normal: '全血 一般参考範囲',
          mild_high: '軽〜中等度高値域',
          marked_high: '著明高値域',
        } as Record<ManganeseBand, string>,
        rowNotes: {
          marked_low:
            '全血下限を大きく下回る区分です。長期の無補充 TPN や重度吸収不良などのほか、検体種別の取り違え（血清検体）でないか確認が必要です。',
          low: '全血の一般的下限（約 4 µg/L）を下回ります。なお検体が全血ではなく血清・血漿である場合、この数値域はむしろ高値に相当するためご注意ください。',
          normal:
            '成人の全血マンガン一般参考範囲（約 4.0–15.0 µg/L、施設・測定法差あり）。血清・血漿検体の判定には使用できません。',
          mild_high:
            '軽〜中等度の全血高値域です。職業曝露（溶接・金属加工等）、静脈栄養（TPN）中のマンガン量、胆汁うっ滞、鉄欠乏による吸収亢進、採血管汚染を確認してください。',
          marked_high:
            '著明な全血高値域（> 30 µg/L）です。職業/環境曝露歴、TPN 投与量、肝胆道機能、神経症状の有無を含め速やかに医師へご相談ください。',
        } as Record<ManganeseBand, string>,
        formulaSectionTitle: '換算係数口径と臨床上の注意点',
        caveats: [
          {
            title: 'マンガン原子量（Mn = 54.938 g/mol）に基づく換算口径',
            desc: `マンガン原子量 ${MANGANESE_ATOMIC_WEIGHT} g/mol より、1 µg/L = 1/${MANGANESE_ATOMIC_WEIGHT} ≈ ${MANGANESE_UMOL_PER_UG_L.toFixed(5)} µmol/L（≈ 0.01820 µmol/L）、1 µg/dL = ${MANGANESE_UG_L_PER_UG_DL} µg/L ≈ ${MANGANESE_UMOL_PER_UG_DL.toFixed(4)} µmol/L（≈ 0.1820 µmol/L）、逆に 1 µmol/L = ${MANGANESE_UG_L_PER_UMOL} µg/L = ${(MANGANESE_UG_L_PER_UMOL * MANGANESE_UG_DL_PER_UG_L).toFixed(4)} µg/dL となります。`,
          },
          {
            title: '全血と血清・血漿の参考範囲は混用不可',
            desc: '血中マンガンの多くは赤血球内に存在するため、全血（約 4–15 µg/L）は血清/血漿（約 0.4–1.5 µg/L）より約10倍高値になります。単位換算式自体は共通ですが、参考範囲の適用にあたっては検体種別を厳密に区別してください。',
          },
          {
            title: '主に胆汁排泄・職業曝露と静脈栄養が上昇の主因',
            desc: 'マンガンは尿中ではなく主に胆汁を介して糞便へ排泄されます。溶接・精錬などの職業曝露、静脈栄養（TPN）製剤による過剰負荷、胆汁うっ滞性肝疾患が高値の代表的な背景です。',
          },
          {
            title: '曝露歴と併用評価・医師の判断に代わるものではありません',
            desc: '血中マンガンの解釈には職業歴・食事/輸液歴・検体汚染の有無の検証が不可欠です。基準範囲は検査機関により異なり、本ツールは参考用であり医師の判断に代わるものではありません。',
          },
        ],
        reportTitle: 'DevToolBox 全血マンガン単位換算レポート',
        reportResultPrefix: '換算結果（全血マンガン Mn）',
        reportBandPrefix: '全血参考区分',
        reportBasisLine: `換算係数口径: Mn = ${MANGANESE_ATOMIC_WEIGHT} g/mol、1 µg/L ≈ 0.01820 µmol/L、1 µg/dL = 10 µg/L ≈ 0.1820 µmol/L`,
        reportDisclaimer:
          '免責事項: 基準範囲は検査機関と検体種別（全血約 4–15 µg/L vs 血清約 0.4–1.5 µg/L・混用不可）により異なります。Mn は主に胆汁排泄され、職業曝露・静脈栄養が上昇の主な原因です。曝露歴を踏まえて解釈してください。参考用であり医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応のマンガン単位です。',
          empty_value: 'マンガンの値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_MANGANESE_UG_L}–${MAX_MANGANESE_UG_L} µg/L（${MIN_MANGANESE_UG_DL}–${MAX_MANGANESE_UG_DL} µg/dL、${MIN_MANGANESE_UMOL_L}–${MAX_MANGANESE_UMOL_L.toFixed(3)} µmol/L）です。`,
        } as Record<ManganeseErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 全血与血清参考区间不可混用 · 因实验室而异',
      disclaimerBody:
        '本工具参考区间针对全血锰（Mn，成人常见约为 4–15 µg/L，即 0.40–1.50 µg/dL 或 0.0728–0.2730 µmol/L）；血清/血浆锰参考区间远低于全血（约 0.4–1.5 µg/L），两者绝对不可混用。参考区间因实验室与标本类型而异。锰主要经胆汁排泄，职业暴露（如电焊、冶炼）与肠外营养（TPN）是升高常见原因，结果解读须结合暴露史并由医生评估。',
      presetsLabel: '快捷预设',
      presetNames: {
        normal_9_5ug_l: '9.5 µg/L（全血正常）',
        normal_0_18umol: '0.18 µmol/L（全血正常）',
        normal_0_95ug_dl: '0.95 µg/dL（全血正常）',
        low_3ug_l: '3.0 µg/L（偏低示例）',
        mild_high_22ug_l: '22 µg/L（轻中度偏高）',
        marked_high_45ug_l: '45 µg/L（显著偏高）',
      } as Record<ManganesePreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle: '全血锰三单位双向换算（µg/L ↔ µg/dL ↔ µmol/L）',
      unitLabel: '全血锰输入单位',
      inputLabel: '全血锰（Mn）实测值',
      inputHint:
        unit === 'ug_l'
          ? `有效范围：${MIN_MANGANESE_UG_L}–${MAX_MANGANESE_UG_L} µg/L · 1 µg/L = ${MANGANESE_UG_DL_PER_UG_L} µg/dL ≈ ${MANGANESE_UMOL_PER_UG_L.toFixed(5)} µmol/L`
          : unit === 'ug_dl'
            ? `有效范围：${MIN_MANGANESE_UG_DL}–${MAX_MANGANESE_UG_DL} µg/dL · 1 µg/dL = ${MANGANESE_UG_L_PER_UG_DL} µg/L ≈ ${MANGANESE_UMOL_PER_UG_DL.toFixed(4)} µmol/L`
            : `有效范围：${MIN_MANGANESE_UMOL_L}–${MAX_MANGANESE_UMOL_L.toFixed(3)} µmol/L · 1 µmol/L = ${MANGANESE_UG_L_PER_UMOL} µg/L = ${(MANGANESE_UG_L_PER_UMOL * MANGANESE_UG_DL_PER_UG_L).toFixed(4)} µg/dL`,
      resultsTitle: '换算结果与全血参考区间定位',
      factorLabels: {
        ug_l: `µmol/L × ${MANGANESE_UG_L_PER_UMOL}`,
        ug_dl: `µg/L × ${MANGANESE_UG_DL_PER_UG_L}`,
        umol_l: `1 µg/L ≈ ${MANGANESE_UMOL_PER_UG_L.toFixed(5)} µmol/L`,
      },
      spectrumTitle: '全血锰参考刻度 (µg/L·分段刻度)',
      criticalWarningTitle: '显著异常全血锰提示',
      criticalWarningBody:
        '全血锰显著偏高（> 30 µg/L 或 > 0.5461 µmol/L）常见于职业吸入暴露（电焊烟尘、冶炼、采矿、电池生产）、肠外营养（TPN）过量补充、胆汁排泄障碍（胆汁淤积/肝病）、高锰饮水或采血污染；长期高水平暴露有神经毒性风险。显著偏低（< 2 µg/L）较少见。请结合完整暴露史及时就医评估。',
      abnormalNoteTitle: '标本类型区分、胆汁排泄与暴露史提示',
      abnormalNoteBody:
        '全血锰反映红细胞与血浆总量（常见约 4–15 µg/L），而血清/血浆锰仅约 0.4–1.5 µg/L，两者参考区间不可混用。由于锰主要经胆汁排泄而非经肾脏排泄，肝胆淤积、职业暴露与肠外营养是升高常见原因，临床解读须结合暴露史与化验单标注的标本类型。',
      bands: {
        marked_low: '显著偏低参考区间（< 2.0 µg/L）',
        low: '偏低参考区间（2.0–3.9 µg/L）',
        normal: '成人全血常见参考区间（4.0–15.0 µg/L）',
        mild_high: '轻中度偏高参考区间（15.1–30.0 µg/L）',
        marked_high: '显著偏高参考区间（> 30.0 µg/L）',
      } as Record<ManganeseBand, string>,
      refSectionTitle: '成人全血锰常见参考区间分级与对照表（与血清严格区分）',
      refSectionSubtitle:
        '成人全血锰常见参考区间约为 4–15 µg/L（0.40–1.50 µg/dL，0.0728–0.2730 µmol/L）；请注意血清/血浆锰通常仅为 ~0.4–1.5 µg/L（相差约 10 倍），不同实验室与标本类型参考区间不同，严禁混用。',
      tableTitle: '成人全血锰常见参考分级对照表',
      colCategory: '参考分级',
      colUgL: 'µg/L',
      colUgDl: 'µg/dL',
      colUmol: 'µmol/L',
      colNote: '临床提示（仅供参考）',
      rowLabels: {
        marked_low: '显著偏低区间',
        low: '偏低区间',
        normal: '全血常见正常区间',
        mild_high: '轻中度偏高区间',
        marked_high: '显著偏高区间',
      } as Record<ManganeseBand, string>,
      rowNotes: {
        marked_low:
          '明显低于全血常规下限，临床较罕见，可见于长期无锰肠外营养或严重吸收不良；首先需核实标本类型是否为全血而非血清。',
        low: '略低于全血常见参考下限（约 4 µg/L）。特别注意：若化验单标本实为血清/血浆而非全血，该数值对血清反而已属偏高！',
        normal:
          '成人全血锰常见参考区间（约 4.0–15.0 µg/L，因实验室与检测方法而异）；严禁直接套用于血清或血浆锰报告。',
        mild_high:
          '轻中度偏高，常见于电焊/冶炼等职业暴露、肠外营养（TPN）配方含锰较高、胆汁淤积、缺铁伴随锰吸收增加或采血污染；须结合暴露史复核。',
        marked_high:
          '显著升高区间（> 30 µg/L），多见于明显职业/环境锰暴露、肠外营养过量或肝胆排泄受阻；如伴随乏力、震颤或步态异常等表现请及时就医。',
      } as Record<ManganeseBand, string>,
      formulaSectionTitle: '换算系数口径与临床注意事项',
      caveats: [
        {
          title: '基于锰原子量（Mn = 54.938 g/mol）的换算口径',
          desc: `按元素锰标准原子量 ${MANGANESE_ATOMIC_WEIGHT} g/mol 计算：1 µg/L = 1/${MANGANESE_ATOMIC_WEIGHT} ≈ ${MANGANESE_UMOL_PER_UG_L.toFixed(5)} µmol/L（常用约 0.01820 µmol/L），1 µg/dL = ${MANGANESE_UG_L_PER_UG_DL} µg/L ≈ ${MANGANESE_UMOL_PER_UG_DL.toFixed(4)} µmol/L（常用约 0.1820 µmol/L）；反向 1 µmol/L = ${MANGANESE_UG_L_PER_UMOL} µg/L = ${(MANGANESE_UG_L_PER_UMOL * MANGANESE_UG_DL_PER_UG_L).toFixed(4)} µg/dL。`,
        },
        {
          title: '血清与全血参考区间绝对不可混用',
          desc: '血液中绝大部分锰位于红细胞内，因此全血锰参考区间（约 4–15 µg/L）比血清/血浆锰（约 0.4–1.5 µg/L）高约 10 倍。单位数学换算公式通用，但对照参考区间时必须严格区分标本类型。',
        },
        {
          title: '主要经胆汁排泄 · 职业暴露与肠外营养是升高主因',
          desc: '锰几乎不经尿液而主要经胆汁随粪便排泄，因此胆汁淤积性肝病易致蓄积；电焊、冶炼、电池制造等职业吸入暴露以及肠外营养（TPN）是临床全血锰升高的最常见原因。',
        },
        {
          title: '解读须结合暴露史 · 参考区间因实验室而异',
          desc: '单次血锰值需结合职业/饮食/肠外营养暴露史、是否使用专用无微量元素采血管及肝功能综合解读。参考区间因实验室而异，本工具仅供参考，不能替代医生判断。',
        },
      ],
      reportTitle: 'DevToolBox 全血锰单位换算报告',
      reportResultPrefix: '全血锰换算结果（Mn）',
      reportBandPrefix: '全血参考区间定位',
      reportBasisLine: `换算系数口径：锰原子量 Mn = ${MANGANESE_ATOMIC_WEIGHT} g/mol，1 µg/L ≈ 0.01820 µmol/L，1 µg/dL = 10 µg/L ≈ 0.1820 µmol/L`,
      reportDisclaimer:
        '免责声明：参考区间因实验室与标本类型（全血约 4–15 µg/L 与血清约 0.4–1.5 µg/L 不可混用）而异；锰主要经胆汁排泄，职业暴露与肠外营养是升高常见原因，解读须结合暴露史；仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的锰单位。',
        empty_value: '请输入全血锰数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '全血锰数值必须大于 0。',
        value_out_of_range: `请输入有效全血锰范围：${MIN_MANGANESE_UG_L}–${MAX_MANGANESE_UG_L} µg/L（${MIN_MANGANESE_UG_DL}–${MAX_MANGANESE_UG_DL} µg/dL，${MIN_MANGANESE_UMOL_L}–${MAX_MANGANESE_UMOL_L.toFixed(3)} µmol/L）。`,
      } as Record<ManganeseErrorCode, string>,
    }
  }, [language, unit])

  const handleUnitSwitch = (nextUnit: ManganeseUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertManganese(parsed, unit, nextUnit)
      setValue(formatInputForUnit(converted, nextUnit))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: ManganesePreset) => {
    setUnit(preset.unit)
    setValue(preset.value)
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
  }

  const gaugePct = useMemo(() => {
    if (!data) return 0
    return computeGaugePct(data.rawUgL)
  }, [data])

  const reportText = useMemo(() => {
    if (!data) return ''
    return [
      ui.reportTitle,
      '------------------------------',
      `${ui.reportResultPrefix}:`,
      `  µg/L:   ${data.ugL.toFixed(1)} µg/L`,
      `  µg/dL:  ${data.ugDl.toFixed(2)} µg/dL`,
      `  µmol/L: ${data.umolL.toFixed(4)} µmol/L`,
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
                {MANGANESE_UNIT_OPTIONS.map(opt => (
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
                htmlFor="manganese-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="manganese-value-input"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {MANGANESE_UNIT_OPTIONS.find(u => u.id === unit)?.label}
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
                      unit === 'ug_l'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      µg/L
                    </div>
                    <div className="mt-1 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.ugL.toFixed(1)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.ug_l}
                    </div>
                  </div>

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
                      {data.ugDl.toFixed(2)}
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
                      {data.umolL.toFixed(4)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.umol_l}
                    </div>
                  </div>
                </div>

                {/* Spectrum Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                    <span>{ui.spectrumTitle}</span>
                    <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                      {data.ugL.toFixed(1)} µg/L ({data.ugDl.toFixed(2)}{' '}
                      µg/dL · {data.umolL.toFixed(4)} µmol/L)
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
                    <th className="py-2 pr-3 font-medium">{ui.colUgL}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colUgDl}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colUmol}</th>
                    <th className="py-2 font-medium">{ui.colNote}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                  {MANGANESE_REFERENCE_RANGES.map(row => {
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
                          {row.ugLRange}
                        </td>
                        <td className="py-2.5 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                          {row.ugDlRange}
                        </td>
                        <td className="py-2.5 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                          {row.umolLRange}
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
