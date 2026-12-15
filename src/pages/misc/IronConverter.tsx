import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  IRON_ATOMIC_WEIGHT,
  IRON_MARKED_LOW_MAX_UG_DL,
  IRON_MG_L_PER_UG_DL,
  IRON_MILD_HIGH_MAX_UG_DL,
  IRON_NORMAL_HIGH_UG_DL,
  IRON_NORMAL_LOW_UG_DL,
  IRON_REFERENCE_RANGES,
  IRON_UG_DL_PER_MG_L,
  IRON_UG_DL_PER_UMOL,
  IRON_UMOL_PER_UG_DL,
  MAX_IRON_MG_L,
  MAX_IRON_UG_DL,
  MAX_IRON_UMOL_L,
  MIN_IRON_MG_L,
  MIN_IRON_UG_DL,
  MIN_IRON_UMOL_L,
  convertIron,
  parseAndCalculateIron,
  type IronBand,
  type IronErrorCode,
  type IronUnit,
} from '../../lib/ironConverter'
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

interface IronPreset {
  id:
    | 'normal_100ug'
    | 'normal_18umol'
    | 'low_38ug'
    | 'marked_low_25ug'
    | 'marked_high_280ug'
  unit: IronUnit
  value: string
}

const PRESETS: readonly IronPreset[] = [
  { id: 'normal_100ug', unit: 'ug_dl', value: '100' },
  { id: 'normal_18umol', unit: 'umol_l', value: '18.0' },
  { id: 'low_38ug', unit: 'ug_dl', value: '38' },
  { id: 'marked_low_25ug', unit: 'ug_dl', value: '25' },
  { id: 'marked_high_280ug', unit: 'ug_dl', value: '280' },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAND_BADGE_COLORS: Record<IronBand, string> = {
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
  band: IronBand
  min: number
  max: number
  startPct: number
  widthPct: number
  color: string
  title: string
}

const SPECTRUM_MAX_DISPLAY_UG_DL = 320

const SPECTRUM_SEGMENTS: readonly SpectrumSegment[] = [
  {
    band: 'marked_low',
    min: MIN_IRON_UG_DL,
    max: IRON_MARKED_LOW_MAX_UG_DL,
    startPct: 0,
    widthPct: 14,
    color: 'bg-indigo-500',
    title: '< 30 µg/dL',
  },
  {
    band: 'low',
    min: IRON_MARKED_LOW_MAX_UG_DL,
    max: IRON_NORMAL_LOW_UG_DL,
    startPct: 14,
    widthPct: 14,
    color: 'bg-sky-400',
    title: '30 – 49.9 µg/dL',
  },
  {
    band: 'normal',
    min: IRON_NORMAL_LOW_UG_DL,
    max: IRON_NORMAL_HIGH_UG_DL,
    startPct: 28,
    widthPct: 38,
    color: 'bg-emerald-500',
    title: '50 – 175 µg/dL',
  },
  {
    band: 'mild_high',
    min: IRON_NORMAL_HIGH_UG_DL,
    max: IRON_MILD_HIGH_MAX_UG_DL,
    startPct: 66,
    widthPct: 18,
    color: 'bg-amber-400',
    title: '175.1 – 250 µg/dL',
  },
  {
    band: 'marked_high',
    min: IRON_MILD_HIGH_MAX_UG_DL,
    max: SPECTRUM_MAX_DISPLAY_UG_DL,
    startPct: 84,
    widthPct: 16,
    color: 'bg-rose-600',
    title: '> 250 µg/dL',
  },
] as const

const SPECTRUM_TICKS: readonly { pct: number; label: string }[] = [
  { pct: 0, label: '1' },
  { pct: 14, label: '30' },
  { pct: 28, label: '50' },
  { pct: 66, label: '175' },
  { pct: 84, label: '250' },
  { pct: 100, label: '320+' },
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

const IRON_UNIT_OPTIONS: readonly { id: IronUnit; label: string }[] = [
  { id: 'ug_dl', label: 'µg/dL' },
  { id: 'umol_l', label: 'µmol/L' },
  { id: 'mg_l', label: 'mg/L' },
]

function formatInputForUnit(val: number, unit: IronUnit): string {
  if (unit === 'ug_dl') return val.toFixed(1)
  if (unit === 'umol_l') return val.toFixed(2)
  return val.toFixed(3)
}

export default function IronConverter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<IronUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculateIron({ value, unit }),
    [value, unit]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const error = !result.ok && 'error' in result ? result.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle:
          'For Reference Only · Cannot Replace Medical Judgment · Lab & Sex Ranges Vary',
        disclaimerBody:
          'Adult serum iron reference intervals vary by sex, laboratory, and assay method (commonly ~50–175 µg/dL, or 8.95–31.34 µmol/L; often slightly higher in males than females). Serum iron fluctuates markedly throughout the day and after iron-containing meals or supplements, so a single value must be interpreted by a physician alongside ferritin, transferrin saturation (TSAT), and TIBC/UIBC. Results are for unit conversion only.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          normal_100ug: '100 µg/dL (Normal)',
          normal_18umol: '18.0 µmol/L (Normal)',
          low_38ug: '38 µg/dL (Low)',
          marked_low_25ug: '25 µg/dL (Marked Low)',
          marked_high_280ug: '280 µg/dL (Marked High)',
        } as Record<IronPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle: 'Serum Iron Converter (µg/dL ↔ µmol/L ↔ mg/L)',
        unitLabel: 'Serum Iron Input Unit',
        inputLabel: 'Serum Iron (Fe) Value',
        inputHint:
          unit === 'ug_dl'
            ? `Valid range: ${MIN_IRON_UG_DL}–${MAX_IRON_UG_DL} µg/dL · 1 µg/dL ≈ ${IRON_UMOL_PER_UG_DL.toFixed(3)} µmol/L = ${IRON_MG_L_PER_UG_DL} mg/L`
            : unit === 'umol_l'
              ? `Valid range: ${MIN_IRON_UMOL_L}–${MAX_IRON_UMOL_L} µmol/L · 1 µmol/L = ${IRON_UG_DL_PER_UMOL} µg/dL`
              : `Valid range: ${MIN_IRON_MG_L}–${MAX_IRON_MG_L.toFixed(2)} mg/L · 1 mg/L = ${IRON_UG_DL_PER_MG_L} µg/dL ≈ ${(IRON_UG_DL_PER_MG_L * IRON_UMOL_PER_UG_DL).toFixed(2)} µmol/L`,
        resultsTitle: 'Converted Values & Reference Tier',
        factorLabels: {
          ug_dl: `µmol/L × ${IRON_UG_DL_PER_UMOL}`,
          umol_l: `1 µg/dL ≈ ${IRON_UMOL_PER_UG_DL.toFixed(3)} µmol/L`,
          mg_l: `µg/dL × ${IRON_MG_L_PER_UG_DL}`,
        },
        spectrumTitle: 'Reference Scale (µg/dL, piecewise)',
        criticalWarningTitle: 'Markedly Abnormal Serum Iron Alert',
        criticalWarningBody:
          'Markedly low serum iron (< 30 µg/dL / < 5.37 µmol/L) may indicate significant iron depletion or inflammatory sequestration; markedly elevated levels (> 250 µg/dL / > 44.77 µmol/L) can reflect acute iron ingestion/toxicity, liver injury, or iron overload. Seek prompt physician evaluation.',
        abnormalNoteTitle: 'Diurnal Variation & Co-Interpretation Reminder',
        abnormalNoteBody:
          'Serum iron has pronounced diurnal variation (higher in the morning, up to 20–30%+ lower later in the day) and spikes after oral iron tablets. A physician should evaluate it together with serum ferritin, transferrin saturation (TSAT), TIBC, and CBC.',
        bands: {
          marked_low: 'Markedly Low Range (< 30.0 µg/dL)',
          low: 'Low Range (30.0–49.9 µg/dL)',
          normal: 'Within Typical Adult Reference (50.0–175.0 µg/dL)',
          mild_high: 'Mild–Moderate Elevation (175.1–250.0 µg/dL)',
          marked_high: 'Marked Elevation Range (> 250.0 µg/dL)',
        } as Record<IronBand, string>,
        refSectionTitle: 'Common Adult Serum Iron Reference Intervals & Tiers',
        refSectionSubtitle:
          'Typical adult reference intervals are around 50–175 µg/dL (8.95–31.34 µmol/L, 0.50–1.75 mg/L), varying by sex (males often ~60–175 µg/dL, females ~50–170 µg/dL) and laboratory. Always verify against your lab report.',
        tableTitle: 'Adult Serum Iron Reference & Tier Table',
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
        } as Record<IronBand, string>,
        rowNotes: {
          marked_low:
            'Substantially below typical adult lower limit; seen in advanced iron deficiency or marked inflammatory iron block. Evaluate with ferritin, TSAT, and CBC.',
          low: 'Below typical adult lower limit; may reflect early iron deficiency, chronic blood loss, inflammation/chronic disease, or afternoon diurnal nadir.',
          normal:
            'Typical adult morning fasting reference interval (~50–175 µg/dL; exact cutoffs vary by sex and laboratory). Normal serum iron does not exclude depleted iron stores (low ferritin).',
          mild_high:
            'Mild–moderate elevation; may be seen after recent oral iron supplementation/vitamins, hemolysis, liver inflammation, or early iron overload.',
          marked_high:
            'Markedly elevated; evaluate for hereditary hemochromatosis, acute iron poisoning/overdose, severe hepatocellular necrosis, or transfusion-related iron overload.',
        } as Record<IronBand, string>,
        formulaSectionTitle: 'Conversion Basis & Clinical Caveats',
        caveats: [
          {
            title: 'Atomic-Weight Conversion Basis (Fe = 55.845 g/mol)',
            desc: `Calculated from elemental iron atomic weight (${IRON_ATOMIC_WEIGHT} g/mol): 1 µg/dL = 10/${IRON_ATOMIC_WEIGHT} ≈ ${IRON_UMOL_PER_UG_DL.toFixed(3)} µmol/L = ${IRON_MG_L_PER_UG_DL} mg/L; conversely 1 µmol/L = ${IRON_UG_DL_PER_UMOL} µg/dL ≈ 0.0558 mg/L, and 1 mg/L = ${IRON_UG_DL_PER_MG_L} µg/dL.`,
          },
          {
            title: 'Pronounced Diurnal & Dietary Fluctuation',
            desc: 'Serum iron varies widely over 24 hours—typically peaking in the early morning and falling 20%–30% or more by afternoon/evening—and rises rapidly after iron-rich meals or oral iron supplements. Fasting morning collection is standard.',
          },
          {
            title: 'Must Interpret with Ferritin & Transferrin Saturation',
            desc: 'Serum iron alone cannot distinguish iron deficiency from anemia of chronic inflammation. Physicians interpret it alongside ferritin (iron stores), TIBC, and transferrin saturation (TSAT = serum iron / TIBC × 100%).',
          },
          {
            title: 'Sex & Laboratory Reference Variations',
            desc: 'Reference intervals differ by sex, age, and analytical assay across laboratories (often ~50–175 µg/dL overall). Results are for reference only and cannot replace medical judgment.',
          },
        ],
        reportTitle: 'DevToolBox Serum Iron Conversion Report',
        reportResultPrefix: 'Converted Serum Iron (Fe)',
        reportBandPrefix: 'Reference Tier',
        reportBasisLine: `Conversion Basis: Fe = ${IRON_ATOMIC_WEIGHT} g/mol, 1 µg/dL ≈ ${IRON_UMOL_PER_UG_DL.toFixed(3)} µmol/L = ${IRON_MG_L_PER_UG_DL} mg/L`,
        reportDisclaimer:
          'Disclaimer: Serum iron fluctuates diurnally and must be interpreted with ferritin/TSAT. Lab ranges vary; for reference only, cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported serum iron unit.',
          empty_value: 'Please enter a serum iron value.',
          invalid_value: 'Please enter a valid numeric serum iron value.',
          non_positive_value: 'Serum iron value must be greater than 0.',
          value_out_of_range: `Serum iron must be between ${MIN_IRON_UG_DL}–${MAX_IRON_UG_DL} µg/dL (${MIN_IRON_UMOL_L}–${MAX_IRON_UMOL_L} µmol/L, ${MIN_IRON_MG_L}–${MAX_IRON_MG_L.toFixed(2)} mg/L).`,
        } as Record<IronErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の診断に代わるものではありません・基準範囲は性別・検査機関により異なります',
        disclaimerBody:
          '成人の血清鉄（Fe）の基準範囲は性別・検査機関・測定法により異なります（一般的に約 50–175 µg/dL、8.95–31.34 µmol/L；男性は女性よりやや高め）。血清鉄は日内変動や食事・鉄剤の影響を大きく受けるため、単独では判断せずフェリチンやトランスフェリン飽和度（TSAT）・TIBC とあわせて医師が評価します。換算結果は参考用です。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          normal_100ug: '100 µg/dL（標準例）',
          normal_18umol: '18.0 µmol/L（標準例）',
          low_38ug: '38 µg/dL（低値例）',
          marked_low_25ug: '25 µg/dL（著明低値）',
          marked_high_280ug: '280 µg/dL（著明高値）',
        } as Record<IronPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle: '血清鉄 単位換算（µg/dL ↔ µmol/L ↔ mg/L）',
        unitLabel: '血清鉄 入力単位',
        inputLabel: '血清鉄（Fe）実測値',
        inputHint:
          unit === 'ug_dl'
            ? `有効範囲: ${MIN_IRON_UG_DL}–${MAX_IRON_UG_DL} µg/dL · 1 µg/dL ≈ ${IRON_UMOL_PER_UG_DL.toFixed(3)} µmol/L = ${IRON_MG_L_PER_UG_DL} mg/L`
            : unit === 'umol_l'
              ? `有効範囲: ${MIN_IRON_UMOL_L}–${MAX_IRON_UMOL_L} µmol/L · 1 µmol/L = ${IRON_UG_DL_PER_UMOL} µg/dL`
              : `有効範囲: ${MIN_IRON_MG_L}–${MAX_IRON_MG_L.toFixed(2)} mg/L · 1 mg/L = ${IRON_UG_DL_PER_MG_L} µg/dL ≈ ${(IRON_UG_DL_PER_MG_L * IRON_UMOL_PER_UG_DL).toFixed(2)} µmol/L`,
        resultsTitle: '換算結果と参考区分',
        factorLabels: {
          ug_dl: `µmol/L × ${IRON_UG_DL_PER_UMOL}`,
          umol_l: `1 µg/dL ≈ ${IRON_UMOL_PER_UG_DL.toFixed(3)} µmol/L`,
          mg_l: `µg/dL × ${IRON_MG_L_PER_UG_DL}`,
        },
        spectrumTitle: '参考スケール (µg/dL・区間分割)',
        criticalWarningTitle: '著明な血清鉄異常に関する注意',
        criticalWarningBody:
          '著明な低値（< 30 µg/dL / < 5.37 µmol/L）は高度な鉄欠乏や炎症性鉄利用障害を示唆することがあり、著明な高値（> 250 µg/dL / > 44.77 µmol/L）は急性鉄中毒・肝障害・鉄過剰症などの可能性があります。速やかに医師の評価を受けてください。',
        abnormalNoteTitle: '日内変動および併用指標に関する注意',
        abnormalNoteBody:
          '血清鉄は日内変動が大きく（早朝に高く午後に低下）、鉄サプリメント摂取直後にも上昇します。必ずフェリチン、トランスフェリン飽和度（TSAT）、総鉄結合能（TIBC）、血算（CBC）とあわせて医師が総合判断します。',
        bands: {
          marked_low: '著明低値域（< 30.0 µg/dL）',
          low: '低値域（30.0–49.9 µg/dL）',
          normal: '一般的な成人参考範囲内（50.0–175.0 µg/dL）',
          mild_high: '軽〜中等度高値域（175.1–250.0 µg/dL）',
          marked_high: '著明高値域（> 250.0 µg/dL）',
        } as Record<IronBand, string>,
        refSectionTitle: '成人 血清鉄の一般的な参考範囲と区分',
        refSectionSubtitle:
          '一般的な成人基準範囲の目安は約 50–175 µg/dL（8.95–31.34 µmol/L、0.50–1.75 mg/L）ですが、性別（男性 約60–175、女性 約50–170 µg/dL など）や検査機関により異なります。検査報告書の基準値をご確認ください。',
        tableTitle: '成人 血清鉄 参考範囲・区分対照表',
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
        } as Record<IronBand, string>,
        rowNotes: {
          marked_low:
            '下限を大きく下回る区分です。進行した鉄欠乏や強い炎症による鉄利用低下などでみられ、フェリチン・TSAT・CBC との併用評価が必要です。',
          low: '一般的な成人下限より低値です。潜在的鉄欠乏、慢性出血、慢性炎症、または午後採血による日内低下の影響が考えられます。',
          normal:
            '成人早朝空腹時の一般的な参考範囲（約 50.0–175.0 µg/dL、性別・施設差あり）。血清鉄が正常でもフェリチン低下（貯蔵鉄欠乏）は否定できません。',
          mild_high:
            '軽〜中等度の上昇域です。直近の鉄剤・サプリ内服、検体溶血、肝炎症、初期の鉄過剰などでみられることがあります。',
          marked_high:
            '著明な高値域です。ヘモクロマトーシス等の鉄過剰症、急性鉄中毒・過量摂取、重度肝細胞障害、輸血後鉄過剰などの精査が必要です。',
        } as Record<IronBand, string>,
        formulaSectionTitle: '換算係数口径と臨床上の注意点',
        caveats: [
          {
            title: '鉄原子量（Fe = 55.845 g/mol）に基づく換算口径',
            desc: `鉄原子量 ${IRON_ATOMIC_WEIGHT} g/mol より、1 µg/dL = 10/${IRON_ATOMIC_WEIGHT} ≈ ${IRON_UMOL_PER_UG_DL.toFixed(3)} µmol/L = ${IRON_MG_L_PER_UG_DL} mg/L、1 µmol/L = ${IRON_UG_DL_PER_UMOL} µg/dL ≈ 0.0558 mg/L、1 mg/L = ${IRON_UG_DL_PER_MG_L} µg/dL となります。`,
          },
          {
            title: '日内変動と食事・鉄剤の影響',
            desc: '血清鉄は 1 日の変動が大きく、早朝に最高値を示し午後〜夕方に 20–30% 以上低下することがあります。また鉄剤や高鉄分食の摂取後にも一時的に上昇するため、通常は早朝空腹時採血が推奨されます。',
          },
          {
            title: 'フェリチン・トランスフェリン飽和度との併用解釈',
            desc: '血清鉄単独では鉄欠乏性貧血と慢性炎症に伴う貧血を鑑別できません。必ず貯蔵鉄を示すフェリチン、TIBC、トランスフェリン飽和度（TSAT = 血清鉄 / TIBC × 100%）と合わせて評価します。',
          },
          {
            title: '性別・検査機関による基準範囲の差',
            desc: '基準範囲は男女差や検査機関・試薬により異なります（概ね 50–175 µg/dL）。本ツールの結果は参考用であり、医師の診断に代わるものではありません。',
          },
        ],
        reportTitle: 'DevToolBox 血清鉄単位換算レポート',
        reportResultPrefix: '換算結果（血清鉄 Fe）',
        reportBandPrefix: '参考区分',
        reportBasisLine: `換算係数口径: Fe = ${IRON_ATOMIC_WEIGHT} g/mol、1 µg/dL ≈ ${IRON_UMOL_PER_UG_DL.toFixed(3)} µmol/L = ${IRON_MG_L_PER_UG_DL} mg/L`,
        reportDisclaimer:
          '免責事項: 血清鉄は日内変動が大きく、フェリチンや TSAT との併用評価が必要です。基準範囲は検査機関により異なり、医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応の血清鉄単位です。',
          empty_value: '血清鉄の値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_IRON_UG_DL}–${MAX_IRON_UG_DL} µg/dL（${MIN_IRON_UMOL_L}–${MAX_IRON_UMOL_L} µmol/L、${MIN_IRON_MG_L}–${MAX_IRON_MG_L.toFixed(2)} mg/L）です。`,
        } as Record<IronErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 参考区间因性别与实验室而异',
      disclaimerBody:
        '成人血清铁（Fe）参考区间因性别、医院实验室及检测方法而异（常见约为 50–175 µg/dL，即 8.95–31.34 µmol/L；男性参考下限通常略高于女性）。血清铁日内波动明显且易受进食或口服铁剂影响，单项不能诊断缺铁或铁过载，须由医生结合血清铁蛋白（Ferritin）、转铁蛋白饱和度（TSAT）及总铁结合力（TIBC）综合解读。',
      presetsLabel: '快捷预设',
      presetNames: {
        normal_100ug: '100 µg/dL（常见正常）',
        normal_18umol: '18.0 µmol/L（常见正常）',
        low_38ug: '38 µg/dL（偏低示例）',
        marked_low_25ug: '25 µg/dL（显著偏低）',
        marked_high_280ug: '280 µg/dL（显著偏高）',
      } as Record<IronPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle: '血清铁三单位双向换算（µg/dL ↔ µmol/L ↔ mg/L）',
      unitLabel: '血清铁输入单位',
      inputLabel: '血清铁（Fe）实测值',
      inputHint:
        unit === 'ug_dl'
          ? `有效范围：${MIN_IRON_UG_DL}–${MAX_IRON_UG_DL} µg/dL · 1 µg/dL ≈ ${IRON_UMOL_PER_UG_DL.toFixed(3)} µmol/L = ${IRON_MG_L_PER_UG_DL} mg/L`
          : unit === 'umol_l'
            ? `有效范围：${MIN_IRON_UMOL_L}–${MAX_IRON_UMOL_L} µmol/L · 1 µmol/L = ${IRON_UG_DL_PER_UMOL} µg/dL`
            : `有效范围：${MIN_IRON_MG_L}–${MAX_IRON_MG_L.toFixed(2)} mg/L · 1 mg/L = ${IRON_UG_DL_PER_MG_L} µg/dL ≈ ${(IRON_UG_DL_PER_MG_L * IRON_UMOL_PER_UG_DL).toFixed(2)} µmol/L`,
      resultsTitle: '换算结果与参考区间定位',
      factorLabels: {
        ug_dl: `µmol/L × ${IRON_UG_DL_PER_UMOL}`,
        umol_l: `1 µg/dL ≈ ${IRON_UMOL_PER_UG_DL.toFixed(3)} µmol/L`,
        mg_l: `µg/dL × ${IRON_MG_L_PER_UG_DL}`,
      },
      spectrumTitle: '参考刻度 (µg/dL·分段刻度)',
      criticalWarningTitle: '显著异常血清铁提示',
      criticalWarningBody:
        '显著偏低（< 30 µg/dL 或 < 5.37 µmol/L）多提示明显缺铁或慢性炎症导致的铁利用障碍；显著偏高（> 250 µg/dL 或 > 44.77 µmol/L）需警惕急性铁剂过量/中毒、肝细胞损伤或铁过载，建议尽快就医由医生结合铁代谢全套评估。',
      abnormalNoteTitle: '日内波动与联合指标解读提示',
      abnormalNoteBody:
        '血清铁日内波动大（通常清晨最高、下午至傍晚可下降 20%–30% 以上），且口服铁剂或含铁食物后可短暂升高。临床判读必须结合血清铁蛋白、转铁蛋白饱和度（TSAT）、总铁结合力（TIBC）及血常规综合评估。',
      bands: {
        marked_low: '显著偏低参考区间（< 30.0 µg/dL）',
        low: '偏低参考区间（30.0–49.9 µg/dL）',
        normal: '成人常见参考区间（50.0–175.0 µg/dL）',
        mild_high: '轻中度偏高参考区间（175.1–250.0 µg/dL）',
        marked_high: '显著偏高参考区间（> 250.0 µg/dL）',
      } as Record<IronBand, string>,
      refSectionTitle: '成人血清铁常见参考区间分级与对照表',
      refSectionSubtitle:
        '成人常见血清铁参考区间约为 50–175 µg/dL（8.95–31.34 µmol/L，0.50–1.75 mg/L），因性别（如男性常见约 60–175、女性约 50–170 µg/dL）与实验室检测方法而异，请以化验单为准并咨询医生。',
      tableTitle: '成人血清铁常见参考分级对照表',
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
      } as Record<IronBand, string>,
      rowNotes: {
        marked_low:
          '明显低于常规下限，常见于明显缺铁性贫血或重度慢性炎症铁扣押；须结合铁蛋白、转铁蛋白饱和度（TSAT）及血常规判断。',
        low: '低于常见参考下限，可见于早期铁储备消耗、慢性失血、慢性炎症，或下午/非空腹采血引起的日内生理性走低。',
        normal:
          '成人晨起空腹常见参考区间（约 50.0–175.0 µg/dL，因性别与实验室而异）。注意：血清铁正常不能排除体内储存铁耗竭（低铁蛋白）。',
        mild_high:
          '轻中度偏高，可见于近期服用铁剂/复合维生素、标本轻度溶血、肝功能异常或早期铁过载等情况。',
        marked_high:
          '显著升高区间，需排查遗传性血色病、急性铁中毒/过量摄入、严重肝细胞坏死或多次输血后铁过载等风险，建议及时就医。',
      } as Record<IronBand, string>,
      formulaSectionTitle: '换算系数口径与临床注意事项',
      caveats: [
        {
          title: '基于铁原子量（Fe = 55.845 g/mol）的换算口径',
          desc: `按元素铁原子量 ${IRON_ATOMIC_WEIGHT} g/mol 计算：1 µg/dL = 10/${IRON_ATOMIC_WEIGHT} ≈ ${IRON_UMOL_PER_UG_DL.toFixed(3)} µmol/L = ${IRON_MG_L_PER_UG_DL} mg/L；反向 1 µmol/L = ${IRON_UG_DL_PER_UMOL} µg/dL ≈ 0.0558 mg/L，1 mg/L = ${IRON_UG_DL_PER_MG_L} µg/dL。`,
        },
        {
          title: '日内波动大且易受饮食/铁剂干扰',
          desc: '血清铁存在显著昼夜节律，通常清晨最高、下午和晚间可下降 20%–30% 甚至更多；口服铁剂或富含铁饮食后可短暂明显升高，因此临床常要求晨起空腹采血。',
        },
        {
          title: '须结合铁蛋白与转铁蛋白饱和度（TSAT）解读',
          desc: '单靠血清铁无法区分缺铁性贫血与慢性病/炎症性贫血。医生通常会结合血清铁蛋白（反映储存铁）、总铁结合力（TIBC）及转铁蛋白饱和度（TSAT = 血清铁 / TIBC × 100%）共同判断。',
        },
        {
          title: '性别与实验室区间差异',
          desc: '不同医院试剂盒与男女参考范围存在差异（常见约 50–175 µg/dL）。本工具换算结果仅供参考，不能替代医生诊断或治疗建议。',
        },
      ],
      reportTitle: 'DevToolBox 血清铁单位换算报告',
      reportResultPrefix: '血清铁换算结果（Fe）',
      reportBandPrefix: '参考区间定位',
      reportBasisLine: `换算系数口径：铁原子量 Fe = ${IRON_ATOMIC_WEIGHT} g/mol，1 µg/dL ≈ ${IRON_UMOL_PER_UG_DL.toFixed(3)} µmol/L = ${IRON_MG_L_PER_UG_DL} mg/L`,
      reportDisclaimer:
        '免责声明：血清铁日内波动大，须结合铁蛋白/转铁蛋白饱和度解读；参考区间因性别与实验室而异，仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的血清铁单位。',
        empty_value: '请输入血清铁数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '血清铁数值必须大于 0。',
        value_out_of_range: `请输入有效血清铁范围：${MIN_IRON_UG_DL}–${MAX_IRON_UG_DL} µg/dL（${MIN_IRON_UMOL_L}–${MAX_IRON_UMOL_L} µmol/L，${MIN_IRON_MG_L}–${MAX_IRON_MG_L.toFixed(2)} mg/L）。`,
      } as Record<IronErrorCode, string>,
    }
  }, [language, unit])

  const handleUnitSwitch = (nextUnit: IronUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertIron(parsed, unit, nextUnit)
      setValue(formatInputForUnit(converted, nextUnit))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: IronPreset) => {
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
                {IRON_UNIT_OPTIONS.map(opt => (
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
                htmlFor="iron-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="iron-value-input"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {IRON_UNIT_OPTIONS.find(u => u.id === unit)?.label}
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
                  {IRON_REFERENCE_RANGES.map(row => {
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
