import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  COPPER_ATOMIC_WEIGHT,
  COPPER_MARKED_LOW_MAX_UG_DL,
  COPPER_MG_L_PER_UG_DL,
  COPPER_MILD_HIGH_MAX_UG_DL,
  COPPER_NORMAL_HIGH_UG_DL,
  COPPER_NORMAL_LOW_UG_DL,
  COPPER_REFERENCE_RANGES,
  COPPER_UG_DL_PER_MG_L,
  COPPER_UG_DL_PER_UMOL,
  COPPER_UMOL_PER_UG_DL,
  MAX_COPPER_MG_L,
  MAX_COPPER_UG_DL,
  MAX_COPPER_UMOL_L,
  MIN_COPPER_MG_L,
  MIN_COPPER_UG_DL,
  MIN_COPPER_UMOL_L,
  convertCopper,
  parseAndCalculateCopper,
  type CopperBand,
  type CopperErrorCode,
  type CopperUnit,
} from '../../lib/copperConverter'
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

interface CopperPreset {
  id:
    | 'normal_105ug'
    | 'normal_16umol'
    | 'low_60ug'
    | 'marked_low_40ug'
    | 'mild_high_165ug'
  unit: CopperUnit
  value: string
}

const PRESETS: readonly CopperPreset[] = [
  { id: 'normal_105ug', unit: 'ug_dl', value: '105' },
  { id: 'normal_16umol', unit: 'umol_l', value: '16.5' },
  { id: 'low_60ug', unit: 'ug_dl', value: '60' },
  { id: 'marked_low_40ug', unit: 'ug_dl', value: '40' },
  { id: 'mild_high_165ug', unit: 'ug_dl', value: '165' },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAND_BADGE_COLORS: Record<CopperBand, string> = {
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
  band: CopperBand
  min: number
  max: number
  startPct: number
  widthPct: number
  color: string
  title: string
}

const SPECTRUM_MAX_DISPLAY_UG_DL = 260

const SPECTRUM_SEGMENTS: readonly SpectrumSegment[] = [
  {
    band: 'marked_low',
    min: MIN_COPPER_UG_DL,
    max: COPPER_MARKED_LOW_MAX_UG_DL,
    startPct: 0,
    widthPct: 18,
    color: 'bg-indigo-500',
    title: '< 50 µg/dL',
  },
  {
    band: 'low',
    min: COPPER_MARKED_LOW_MAX_UG_DL,
    max: COPPER_NORMAL_LOW_UG_DL,
    startPct: 18,
    widthPct: 14,
    color: 'bg-sky-400',
    title: '50 – 69.9 µg/dL',
  },
  {
    band: 'normal',
    min: COPPER_NORMAL_LOW_UG_DL,
    max: COPPER_NORMAL_HIGH_UG_DL,
    startPct: 32,
    widthPct: 36,
    color: 'bg-emerald-500',
    title: '70 – 140 µg/dL',
  },
  {
    band: 'mild_high',
    min: COPPER_NORMAL_HIGH_UG_DL,
    max: COPPER_MILD_HIGH_MAX_UG_DL,
    startPct: 68,
    widthPct: 16,
    color: 'bg-amber-400',
    title: '140.1 – 200 µg/dL',
  },
  {
    band: 'marked_high',
    min: COPPER_MILD_HIGH_MAX_UG_DL,
    max: SPECTRUM_MAX_DISPLAY_UG_DL,
    startPct: 84,
    widthPct: 16,
    color: 'bg-rose-600',
    title: '> 200 µg/dL',
  },
] as const

const SPECTRUM_TICKS: readonly { pct: number; label: string }[] = [
  { pct: 0, label: '1' },
  { pct: 18, label: '50' },
  { pct: 32, label: '70' },
  { pct: 68, label: '140' },
  { pct: 84, label: '200' },
  { pct: 100, label: '260+' },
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

const COPPER_UNIT_OPTIONS: readonly { id: CopperUnit; label: string }[] = [
  { id: 'ug_dl', label: 'µg/dL' },
  { id: 'umol_l', label: 'µmol/L' },
  { id: 'mg_l', label: 'mg/L' },
]

function formatInputForUnit(val: number, unit: CopperUnit): string {
  if (unit === 'ug_dl') return val.toFixed(1)
  if (unit === 'umol_l') return val.toFixed(2)
  return val.toFixed(3)
}

export default function CopperConverter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<CopperUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculateCopper({ value, unit }),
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
          'Adult serum copper reference intervals vary by laboratory, sex, and pregnancy status (commonly ~70–140 µg/dL, or 11.02–22.03 µmol/L; often higher in women, estrogen use, and pregnancy). Most circulating copper is bound to ceruloplasmin; evaluating Wilson disease or copper disorders requires co-interpreting ceruloplasmin, free/non-ceruloplasmin copper, urinary copper, and clinical findings with a physician.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          normal_105ug: '105 µg/dL (Normal)',
          normal_16umol: '16.5 µmol/L (Normal)',
          low_60ug: '60 µg/dL (Low)',
          marked_low_40ug: '40 µg/dL (Marked Low)',
          mild_high_165ug: '165 µg/dL (Pregnancy / Mild High)',
        } as Record<CopperPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle: 'Serum Copper Converter (µg/dL ↔ µmol/L ↔ mg/L)',
        unitLabel: 'Serum Copper Input Unit',
        inputLabel: 'Serum Copper (Cu) Value',
        inputHint:
          unit === 'ug_dl'
            ? `Valid range: ${MIN_COPPER_UG_DL}–${MAX_COPPER_UG_DL} µg/dL · 1 µg/dL ≈ ${COPPER_UMOL_PER_UG_DL.toFixed(3)} µmol/L = ${COPPER_MG_L_PER_UG_DL} mg/L`
            : unit === 'umol_l'
              ? `Valid range: ${MIN_COPPER_UMOL_L}–${MAX_COPPER_UMOL_L.toFixed(2)} µmol/L · 1 µmol/L = ${COPPER_UG_DL_PER_UMOL} µg/dL`
              : `Valid range: ${MIN_COPPER_MG_L}–${MAX_COPPER_MG_L.toFixed(2)} mg/L · 1 mg/L = ${COPPER_UG_DL_PER_MG_L} µg/dL ≈ ${(COPPER_UG_DL_PER_MG_L * COPPER_UMOL_PER_UG_DL).toFixed(2)} µmol/L`,
        resultsTitle: 'Converted Values & Reference Tier',
        factorLabels: {
          ug_dl: `µmol/L × ${COPPER_UG_DL_PER_UMOL}`,
          umol_l: `1 µg/dL ≈ ${COPPER_UMOL_PER_UG_DL.toFixed(3)} µmol/L`,
          mg_l: `µg/dL × ${COPPER_MG_L_PER_UG_DL}`,
        },
        spectrumTitle: 'Reference Scale (µg/dL, piecewise)',
        criticalWarningTitle: 'Markedly Abnormal Serum Copper Alert',
        criticalWarningBody:
          'Markedly low serum copper (< 50 µg/dL / < 7.87 µmol/L) can occur in copper deficiency (malabsorption, bariatric surgery, excess zinc intake), Menkes disease, or paradoxically in Wilson disease due to low ceruloplasmin; markedly high levels (> 200 µg/dL / > 31.47 µmol/L) can reflect acute-phase inflammation, pregnancy/estrogen effect, cholestasis, or copper toxicity. Interpret alongside ceruloplasmin and clinical evaluation.',
        abnormalNoteTitle: 'Ceruloplasmin Binding & Wilson Disease Caveat',
        abnormalNoteBody:
          'Over 90% of serum copper is bound to ceruloplasmin. In Wilson disease, total serum copper is often paradoxically low while free (non-ceruloplasmin-bound) copper and 24-hour urinary copper are elevated; conversely, women, pregnancy, oral contraceptives, and acute inflammation raise ceruloplasmin and total serum copper. Never interpret total serum copper in isolation.',
        bands: {
          marked_low: 'Markedly Low Range (< 50.0 µg/dL)',
          low: 'Low Range (50.0–69.9 µg/dL)',
          normal: 'Within Typical Adult Reference (70.0–140.0 µg/dL)',
          mild_high: 'Mild–Moderate Elevation (140.1–200.0 µg/dL)',
          marked_high: 'Marked Elevation Range (> 200.0 µg/dL)',
        } as Record<CopperBand, string>,
        refSectionTitle: 'Common Adult Serum Copper Reference Intervals & Tiers',
        refSectionSubtitle:
          'Typical adult reference intervals are around 70–140 µg/dL (11.02–22.03 µmol/L, 0.70–1.40 mg/L), with higher values commonly seen in women and during pregnancy. Intervals vary by laboratory; always check your lab report.',
        tableTitle: 'Adult Serum Copper Reference & Tier Table',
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
        } as Record<CopperBand, string>,
        rowNotes: {
          marked_low:
            'Substantially below typical adult lower limit; evaluate for malabsorption, excess zinc supplementation, nephrotic loss, or low ceruloplasmin (including Wilson disease workup with ceruloplasmin & 24h urine Cu).',
          low: 'Below typical adult lower limit (~70 µg/dL); may reflect mild copper depletion or reduced ceruloplasmin. Must be interpreted with ceruloplasmin and clinical context.',
          normal:
            'Typical non-pregnant adult reference interval (~70–140 µg/dL; women often trend slightly higher than men; cutoffs vary by lab). Does not exclude Wilson disease without ceruloplasmin/clinical assessment.',
          mild_high:
            'Mild–moderate elevation; frequently seen physiologically in pregnancy or estrogen/oral contraceptive use, or reactively during acute-phase inflammation/infection (ceruloplasmin is an acute-phase reactant).',
          marked_high:
            'Markedly elevated (> 200 µg/dL); may reflect advanced pregnancy, severe inflammation, cholestatic liver disease, sample contamination, or acute copper toxicity. Seek physician evaluation.',
        } as Record<CopperBand, string>,
        formulaSectionTitle: 'Conversion Basis & Clinical Caveats',
        caveats: [
          {
            title: 'Atomic-Weight Conversion Basis (Cu = 63.546 g/mol)',
            desc: `Calculated from elemental copper atomic weight (${COPPER_ATOMIC_WEIGHT} g/mol): 1 µg/dL = 10/${COPPER_ATOMIC_WEIGHT} ≈ ${COPPER_UMOL_PER_UG_DL.toFixed(3)} µmol/L = ${COPPER_MG_L_PER_UG_DL} mg/L; conversely 1 µmol/L = ${COPPER_UG_DL_PER_UMOL} µg/dL ≈ 0.0635 mg/L, and 1 mg/L = ${COPPER_UG_DL_PER_MG_L} µg/dL.`,
          },
          {
            title: 'Bound to Ceruloplasmin & Wilson Disease Nuance',
            desc: 'Most serum copper is bound to ceruloplasmin. Interpreting Wilson disease requires serum ceruloplasmin, calculated non-ceruloplasmin copper, and 24-hour urinary copper alongside clinical signs—total serum copper alone is often misleadingly low in Wilson disease.',
          },
          {
            title: 'Female Sex, Pregnancy & Inflammation Elevations',
            desc: 'Estrogen stimulates hepatic ceruloplasmin synthesis, so healthy women, oral contraceptive users, and especially pregnant individuals commonly show higher serum copper levels. Ceruloplasmin is also an acute-phase protein that rises during infection or inflammation.',
          },
          {
            title: 'Lab Reference Ranges Vary · Reference Only',
            desc: 'Reference intervals differ by laboratory, method, sex, and pregnancy trimester (~70–140 µg/dL general adult guide). Results from this converter are for reference only and cannot replace medical judgment.',
          },
        ],
        reportTitle: 'DevToolBox Serum Copper Conversion Report',
        reportResultPrefix: 'Converted Serum Copper (Cu)',
        reportBandPrefix: 'Reference Tier',
        reportBasisLine: `Conversion Basis: Cu = ${COPPER_ATOMIC_WEIGHT} g/mol, 1 µg/dL ≈ ${COPPER_UMOL_PER_UG_DL.toFixed(3)} µmol/L = ${COPPER_MG_L_PER_UG_DL} mg/L`,
        reportDisclaimer:
          'Disclaimer: Serum copper is mostly bound to ceruloplasmin, trends higher in women/pregnancy, and must be co-interpreted with ceruloplasmin & clinical context (e.g., Wilson disease). Lab ranges vary; for reference only, cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported serum copper unit.',
          empty_value: 'Please enter a serum copper value.',
          invalid_value: 'Please enter a valid numeric serum copper value.',
          non_positive_value: 'Serum copper value must be greater than 0.',
          value_out_of_range: `Serum copper must be between ${MIN_COPPER_UG_DL}–${MAX_COPPER_UG_DL} µg/dL (${MIN_COPPER_UMOL_L}–${MAX_COPPER_UMOL_L.toFixed(2)} µmol/L, ${MIN_COPPER_MG_L}–${MAX_COPPER_MG_L.toFixed(2)} mg/L).`,
        } as Record<CopperErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の診断に代わるものではありません・基準範囲は検査機関により異なります',
        disclaimerBody:
          '成人の血清銅（Cu）の基準範囲は検査機関・性別・妊娠の有無により異なります（一般的に約 70–140 µg/dL、11.02–22.03 µmol/L。女性や妊娠中は高めになりやすい）。血清銅の大部分はセルロプラスミンと結合して存在するため、ウィルソン病などの評価では必ずセルロプラスミンや尿中銅・臨床所見とあわせて医師が判断します。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          normal_105ug: '105 µg/dL（標準例）',
          normal_16umol: '16.5 µmol/L（標準例）',
          low_60ug: '60 µg/dL（低値例）',
          marked_low_40ug: '40 µg/dL（著明低値）',
          mild_high_165ug: '165 µg/dL（妊娠・軽度高値例）',
        } as Record<CopperPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle: '血清銅 単位換算（µg/dL ↔ µmol/L ↔ mg/L）',
        unitLabel: '血清銅 入力単位',
        inputLabel: '血清銅（Cu）実測値',
        inputHint:
          unit === 'ug_dl'
            ? `有効範囲: ${MIN_COPPER_UG_DL}–${MAX_COPPER_UG_DL} µg/dL · 1 µg/dL ≈ ${COPPER_UMOL_PER_UG_DL.toFixed(3)} µmol/L = ${COPPER_MG_L_PER_UG_DL} mg/L`
            : unit === 'umol_l'
              ? `有効範囲: ${MIN_COPPER_UMOL_L}–${MAX_COPPER_UMOL_L.toFixed(2)} µmol/L · 1 µmol/L = ${COPPER_UG_DL_PER_UMOL} µg/dL`
              : `有効範囲: ${MIN_COPPER_MG_L}–${MAX_COPPER_MG_L.toFixed(2)} mg/L · 1 mg/L = ${COPPER_UG_DL_PER_MG_L} µg/dL ≈ ${(COPPER_UG_DL_PER_MG_L * COPPER_UMOL_PER_UG_DL).toFixed(2)} µmol/L`,
        resultsTitle: '換算結果と参考区分',
        factorLabels: {
          ug_dl: `µmol/L × ${COPPER_UG_DL_PER_UMOL}`,
          umol_l: `1 µg/dL ≈ ${COPPER_UMOL_PER_UG_DL.toFixed(3)} µmol/L`,
          mg_l: `µg/dL × ${COPPER_MG_L_PER_UG_DL}`,
        },
        spectrumTitle: '参考スケール (µg/dL・区間分割)',
        criticalWarningTitle: '著明な血清銅異常に関する注意',
        criticalWarningBody:
          '著明な低値（< 50 µg/dL / < 7.87 µmol/L）は銅欠乏（吸収障害・亜鉛過剰摂取など）やセルロプラスミン低下（ウィルソン病でも低値となることがあります）を示唆する場合があり、著明な高値（> 200 µg/dL / > 31.47 µmol/L）は妊娠・エストロゲン製剤、急性炎症、胆汁うっ滞、銅過剰などを反映することがあります。医師にご相談ください。',
        abnormalNoteTitle: 'セルロプラスミン結合とウィルソン病評価の注意点',
        abnormalNoteBody:
          '血清銅の 90% 以上はセルロプラスミンに結合しています。ウィルソン病では総血清銅がむしろ低値となり遊離銅や 24 時間尿中銅が上昇することがある一方、女性・妊娠中・経口避妊薬服用・炎症ではセルロプラスミン増加に伴い血清銅が高めになります。総血清銅単独での解釈は避けてください。',
        bands: {
          marked_low: '著明低値域（< 50.0 µg/dL）',
          low: '低値域（50.0–69.9 µg/dL）',
          normal: '一般的な成人参考範囲内（70.0–140.0 µg/dL）',
          mild_high: '軽〜中等度高値域（140.1–200.0 µg/dL）',
          marked_high: '著明高値域（> 200.0 µg/dL）',
        } as Record<CopperBand, string>,
        refSectionTitle: '成人 血清銅の一般的な参考範囲と区分',
        refSectionSubtitle:
          '一般的な成人基準範囲の目安は約 70–140 µg/dL（11.02–22.03 µmol/L、0.70–1.40 mg/L）で、女性や妊娠中は高値傾向となります。基準範囲は検査機関により異なりますので、検査報告書の基準値をご確認ください。',
        tableTitle: '成人 血清銅 参考範囲・区分対照表',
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
        } as Record<CopperBand, string>,
        rowNotes: {
          marked_low:
            '下限を大きく下回る区分です。吸収不良、亜鉛過剰による銅吸収阻害、またはセルロプラスミン低値（ウィルソン病精査を含む）などが考慮されます。',
          low: '一般的な成人下限（約 70 µg/dL）より低値です。軽度銅不足やセルロプラスミン低下の可能性があるため、セルロプラスミンとあわせて評価します。',
          normal:
            '非妊娠成人の一般的な参考範囲（約 70.0–140.0 µg/dL、女性はやや高め・施設差あり）。ウィルソン病の除外にはセルロプラスミン等の併用評価が必要です。',
          mild_high:
            '軽〜中等度の上昇域です。女性（特に妊娠中・経口避妊薬服用）での生理的上昇や、急性炎症・感染症に伴う反応性上昇がよくみられます。',
          marked_high:
            '著明な高値域です。妊娠後期、強い炎症反応、胆汁うっ滞性肝疾患、検体汚染、または銅中毒などの評価のため医師にご相談ください。',
        } as Record<CopperBand, string>,
        formulaSectionTitle: '換算係数口径と臨床上の注意点',
        caveats: [
          {
            title: '銅原子量（Cu = 63.546 g/mol）に基づく換算口径',
            desc: `銅原子量 ${COPPER_ATOMIC_WEIGHT} g/mol より、1 µg/dL = 10/${COPPER_ATOMIC_WEIGHT} ≈ ${COPPER_UMOL_PER_UG_DL.toFixed(3)} µmol/L = ${COPPER_MG_L_PER_UG_DL} mg/L、1 µmol/L = ${COPPER_UG_DL_PER_UMOL} µg/dL ≈ 0.0635 mg/L、1 mg/L = ${COPPER_UG_DL_PER_MG_L} µg/dL となります。`,
          },
          {
            title: 'セルロプラスミンとの結合・ウィルソン病の解釈',
            desc: '血中の銅は主にセルロプラスミンと結合しています。ウィルソン病では総血清銅がむしろ低下していることがあり、血清セルロプラスミン・非セルロプラスミン結合銅・尿中銅および臨床所見をあわせて評価する必要があります。',
          },
          {
            title: '女性・妊娠中・炎症による上昇傾向',
            desc: 'エストロゲン作用により肝臓でのセルロプラスミン合成が増えるため、女性、経口避妊薬使用者、特に妊娠中は血清銅が高値になりやすいです。また急性炎症でも反応性に上昇します。',
          },
          {
            title: '検査機関による基準範囲の差・医師判断の代替不可',
            desc: '基準範囲は検査機関・測定法・性別・妊娠週数により異なります（成人目安約 70–140 µg/dL）。本ツールの結果は参考情報であり、医師の判断に代わるものではありません。',
          },
        ],
        reportTitle: 'DevToolBox 血清銅単位換算レポート',
        reportResultPrefix: '換算結果（血清銅 Cu）',
        reportBandPrefix: '参考区分',
        reportBasisLine: `換算係数口径: Cu = ${COPPER_ATOMIC_WEIGHT} g/mol、1 µg/dL ≈ ${COPPER_UMOL_PER_UG_DL.toFixed(3)} µmol/L = ${COPPER_MG_L_PER_UG_DL} mg/L`,
        reportDisclaimer:
          '免責事項: 血清銅は主にセルロプラスミンと結合し、女性・妊娠中で高めとなるほか、ウィルソン病等はセルロプラスミンと臨床所見の併用評価が必須です。基準範囲は検査機関により異なり、医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応の血清銅単位です。',
          empty_value: '血清銅の値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_COPPER_UG_DL}–${MAX_COPPER_UG_DL} µg/dL（${MIN_COPPER_UMOL_L}–${MAX_COPPER_UMOL_L.toFixed(2)} µmol/L、${MIN_COPPER_MG_L}–${MAX_COPPER_MG_L.toFixed(2)} mg/L）です。`,
        } as Record<CopperErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 参考区间因实验室而异',
      disclaimerBody:
        '成人血清铜（Cu）参考区间因医院实验室、性别与妊娠状态而异（常见约为 70–140 µg/dL，即 11.02–22.03 µmol/L；女性及孕期常偏高）。血清铜绝大部分与铜蓝蛋白结合，解读 Wilson 病（肝豆状核变性）或铜代谢异常时须结合血清铜蓝蛋白、游离铜/24 小时尿铜与临床表现，由医生综合判断。',
      presetsLabel: '快捷预设',
      presetNames: {
        normal_105ug: '105 µg/dL（常见正常）',
        normal_16umol: '16.5 µmol/L（常见正常）',
        low_60ug: '60 µg/dL（偏低示例）',
        marked_low_40ug: '40 µg/dL（显著偏低）',
        mild_high_165ug: '165 µg/dL（孕期/轻度偏高）',
      } as Record<CopperPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle: '血清铜三单位双向换算（µg/dL ↔ µmol/L ↔ mg/L）',
      unitLabel: '血清铜输入单位',
      inputLabel: '血清铜（Cu）实测值',
      inputHint:
        unit === 'ug_dl'
          ? `有效范围：${MIN_COPPER_UG_DL}–${MAX_COPPER_UG_DL} µg/dL · 1 µg/dL ≈ ${COPPER_UMOL_PER_UG_DL.toFixed(3)} µmol/L = ${COPPER_MG_L_PER_UG_DL} mg/L`
          : unit === 'umol_l'
            ? `有效范围：${MIN_COPPER_UMOL_L}–${MAX_COPPER_UMOL_L.toFixed(2)} µmol/L · 1 µmol/L = ${COPPER_UG_DL_PER_UMOL} µg/dL`
            : `有效范围：${MIN_COPPER_MG_L}–${MAX_COPPER_MG_L.toFixed(2)} mg/L · 1 mg/L = ${COPPER_UG_DL_PER_MG_L} µg/dL ≈ ${(COPPER_UG_DL_PER_MG_L * COPPER_UMOL_PER_UG_DL).toFixed(2)} µmol/L`,
      resultsTitle: '换算结果与参考区间定位',
      factorLabels: {
        ug_dl: `µmol/L × ${COPPER_UG_DL_PER_UMOL}`,
        umol_l: `1 µg/dL ≈ ${COPPER_UMOL_PER_UG_DL.toFixed(3)} µmol/L`,
        mg_l: `µg/dL × ${COPPER_MG_L_PER_UG_DL}`,
      },
      spectrumTitle: '参考刻度 (µg/dL·分段刻度)',
      criticalWarningTitle: '显著异常血清铜提示',
      criticalWarningBody:
        '显著偏低（< 50 µg/dL 或 < 7.87 µmol/L）可见于铜缺乏（吸收不良、长期过量补锌等）或铜蓝蛋白明显降低（包括 Wilson 病患者总血清铜常反而偏低）；显著偏高（> 200 µg/dL 或 > 31.47 µmol/L）可见于妊娠期、雌激素影响、严重急性炎症、胆汁淤积性肝病或铜过量/中毒。请结合铜蓝蛋白并咨询医生。',
      abnormalNoteTitle: '铜蓝蛋白结合与 Wilson 病临床解读提示',
      abnormalNoteBody:
        '血清中超过 90% 的铜与铜蓝蛋白结合。在 Wilson 病（肝豆状核变性）中，总血清铜常因铜蓝蛋白减少而反常偏低，而游离铜与 24 小时尿铜升高；相反，健康女性、妊娠期、服用含雌激素药物及急性炎症/感染期，铜蓝蛋白合成增加会导致血清铜偏高。切勿仅凭血清铜单项结果自行判断。',
      bands: {
        marked_low: '显著偏低参考区间（< 50.0 µg/dL）',
        low: '偏低参考区间（50.0–69.9 µg/dL）',
        normal: '成人常见参考区间（70.0–140.0 µg/dL）',
        mild_high: '轻中度偏高参考区间（140.1–200.0 µg/dL）',
        marked_high: '显著偏高参考区间（> 200.0 µg/dL）',
      } as Record<CopperBand, string>,
      refSectionTitle: '成人血清铜常见参考区间分级与对照表',
      refSectionSubtitle:
        '成人常见血清铜参考区间约为 70–140 µg/dL（11.02–22.03 µmol/L，0.70–1.40 mg/L），女性与孕期常偏高，且各实验室参考区间存在差异，请以化验单参考区间为准并咨询医生。',
      tableTitle: '成人血清铜常见参考分级对照表',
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
      } as Record<CopperBand, string>,
      rowNotes: {
        marked_low:
          '明显低于常规下限，可见于吸收不良、过量补锌拮抗铜吸收、肾病丢失或低铜蓝蛋白状态（排查 Wilson 病时须同步检查铜蓝蛋白与 24 小时尿铜）。',
        low: '低于常见参考下限（约 70 µg/dL），可能与轻度铜摄入/吸收不足或铜蓝蛋白偏低有关，须结合铜蓝蛋白与临床表现综合评估。',
        normal:
          '非孕期成人常见参考区间（约 70.0–140.0 µg/dL，女性常略高于男性，因实验室而异）。注意：总血清铜正常也不能单独排除 Wilson 病，仍需结合铜蓝蛋白判断。',
        mild_high:
          '轻中度偏高，常见于女性生理偏高、妊娠期、口服避孕药/雌激素影响，或急性炎症/感染导致铜蓝蛋白反应性升高。',
        marked_high:
          '显著升高区间，可见于妊娠中晚期、重度炎症、胆汁淤积、标本污染或急性铜过量/中毒风险，建议结合铜蓝蛋白、肝功能并咨询医生。',
      } as Record<CopperBand, string>,
      formulaSectionTitle: '换算系数口径与临床注意事项',
      caveats: [
        {
          title: '基于铜原子量（Cu = 63.546 g/mol）的换算口径',
          desc: `按元素铜标准原子量 ${COPPER_ATOMIC_WEIGHT} g/mol 计算：1 µg/dL = 10/${COPPER_ATOMIC_WEIGHT} ≈ ${COPPER_UMOL_PER_UG_DL.toFixed(3)} µmol/L = ${COPPER_MG_L_PER_UG_DL} mg/L；反向 1 µmol/L = ${COPPER_UG_DL_PER_UMOL} µg/dL ≈ 0.0635 mg/L，1 mg/L = ${COPPER_UG_DL_PER_MG_L} µg/dL。`,
        },
        {
          title: '血清铜多与铜蓝蛋白结合 · Wilson 病须联合解读',
          desc: '血液中超过 90% 的铜与铜蓝蛋白结合。解读 Wilson 病（肝豆状核变性）不能只看总血清铜（患者总血清铜往往反而偏低），必须结合血清铜蓝蛋白、非铜蓝蛋白结合铜（游离铜）、24 小时尿铜及神经/肝脏临床表现。',
        },
        {
          title: '女性、孕期与炎症反应常使血清铜偏高',
          desc: '雌激素可促进肝脏合成铜蓝蛋白，因此女性、服用含雌激素避孕药者及妊娠期女性血清铜常高于一般成人参考值（孕晚期可更高）；同时铜蓝蛋白属急性时相蛋白，感染或炎症期也会反应性升高。',
        },
        {
          title: '参考区间因实验室而异 · 仅供参考不能替代医生判断',
          desc: '不同医院实验室因检测方法、性别及孕周分组不同，参考区间存在差异（成人常见约 70–140 µg/dL）。本工具换算与分级仅供参考，不能替代医生诊断与治疗建议。',
        },
      ],
      reportTitle: 'DevToolBox 血清铜单位换算报告',
      reportResultPrefix: '血清铜换算结果（Cu）',
      reportBandPrefix: '参考区间定位',
      reportBasisLine: `换算系数口径：铜原子量 Cu = ${COPPER_ATOMIC_WEIGHT} g/mol，1 µg/dL ≈ ${COPPER_UMOL_PER_UG_DL.toFixed(3)} µmol/L = ${COPPER_MG_L_PER_UG_DL} mg/L`,
      reportDisclaimer:
        '免责声明：血清铜多与铜蓝蛋白结合，女性与孕期常偏高，解读 Wilson 病等须结合铜蓝蛋白与临床；参考区间因实验室而异，仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的血清铜单位。',
        empty_value: '请输入血清铜数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '血清铜数值必须大于 0。',
        value_out_of_range: `请输入有效血清铜范围：${MIN_COPPER_UG_DL}–${MAX_COPPER_UG_DL} µg/dL（${MIN_COPPER_UMOL_L}–${MAX_COPPER_UMOL_L.toFixed(2)} µmol/L，${MIN_COPPER_MG_L}–${MAX_COPPER_MG_L.toFixed(2)} mg/L）。`,
      } as Record<CopperErrorCode, string>,
    }
  }, [language, unit])

  const handleUnitSwitch = (nextUnit: CopperUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertCopper(parsed, unit, nextUnit)
      setValue(formatInputForUnit(converted, nextUnit))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: CopperPreset) => {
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
                {COPPER_UNIT_OPTIONS.map(opt => (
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
                htmlFor="copper-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="copper-value-input"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {COPPER_UNIT_OPTIONS.find(u => u.id === unit)?.label}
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
                  {COPPER_REFERENCE_RANGES.map(row => {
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
