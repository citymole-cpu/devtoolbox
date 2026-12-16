import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  MAX_VITAMIN_B6_NG_ML,
  MAX_VITAMIN_B6_NMOL_L,
  MAX_VITAMIN_B6_UG_L,
  MIN_VITAMIN_B6_NG_ML,
  MIN_VITAMIN_B6_NMOL_L,
  MIN_VITAMIN_B6_UG_L,
  VITAMIN_B6_DEFICIENT_MAX_NMOL_L,
  VITAMIN_B6_MARGINAL_MAX_NMOL_L,
  VITAMIN_B6_MOLECULAR_WEIGHT,
  VITAMIN_B6_NG_ML_PER_NMOL,
  VITAMIN_B6_NMOL_PER_NG_ML,
  VITAMIN_B6_REFERENCE_RANGES,
  VITAMIN_B6_SUFFICIENT_MAX_NMOL_L,
  convertVitaminB6,
  parseAndCalculateVitaminB6,
  type VitaminB6Band,
  type VitaminB6ErrorCode,
  type VitaminB6Unit,
} from '../../lib/vitaminB6Converter'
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

interface VitaminB6Preset {
  id:
    | 'deficient_15nmol'
    | 'marginal_25nmol'
    | 'sufficient_15ng'
    | 'sufficient_20ug'
    | 'elevated_200nmol'
  unit: VitaminB6Unit
  value: string
}

const PRESETS: readonly VitaminB6Preset[] = [
  { id: 'deficient_15nmol', unit: 'nmol_l', value: '15' },
  { id: 'marginal_25nmol', unit: 'nmol_l', value: '25' },
  { id: 'sufficient_15ng', unit: 'ng_ml', value: '15' },
  { id: 'sufficient_20ug', unit: 'ug_l', value: '20' },
  { id: 'elevated_200nmol', unit: 'nmol_l', value: '200' },
] as const

const DEFAULT_PRESET = PRESETS[2]

const BAND_BADGE_COLORS: Record<VitaminB6Band, string> = {
  deficient:
    'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900/40 dark:text-rose-300 dark:border-rose-800',
  marginal:
    'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800',
  sufficient:
    'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800',
  elevated:
    'bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-900/40 dark:text-sky-300 dark:border-sky-800',
}

interface SpectrumSegment {
  band: VitaminB6Band
  min: number
  max: number
  startPct: number
  widthPct: number
  color: string
  title: string
}

const SPECTRUM_MAX_DISPLAY_NMOL_L = 250

const SPECTRUM_SEGMENTS: readonly SpectrumSegment[] = [
  {
    band: 'deficient',
    min: MIN_VITAMIN_B6_NMOL_L,
    max: VITAMIN_B6_DEFICIENT_MAX_NMOL_L,
    startPct: 0,
    widthPct: 20,
    color: 'bg-rose-500',
    title: '< 20 nmol/L',
  },
  {
    band: 'marginal',
    min: VITAMIN_B6_DEFICIENT_MAX_NMOL_L,
    max: VITAMIN_B6_MARGINAL_MAX_NMOL_L,
    startPct: 20,
    widthPct: 16,
    color: 'bg-amber-400',
    title: '20 – 30 nmol/L',
  },
  {
    band: 'sufficient',
    min: VITAMIN_B6_MARGINAL_MAX_NMOL_L,
    max: VITAMIN_B6_SUFFICIENT_MAX_NMOL_L,
    startPct: 36,
    widthPct: 44,
    color: 'bg-emerald-500',
    title: '> 30 – 150 nmol/L',
  },
  {
    band: 'elevated',
    min: VITAMIN_B6_SUFFICIENT_MAX_NMOL_L,
    max: SPECTRUM_MAX_DISPLAY_NMOL_L,
    startPct: 80,
    widthPct: 20,
    color: 'bg-sky-500',
    title: '> 150 nmol/L',
  },
] as const

const SPECTRUM_TICKS: readonly { pct: number; label: string }[] = [
  { pct: 0, label: '0.4' },
  { pct: 20, label: '20' },
  { pct: 36, label: '30' },
  { pct: 80, label: '150' },
  { pct: 100, label: '250+' },
]

function computeGaugePct(nmolL: number): number {
  for (const seg of SPECTRUM_SEGMENTS) {
    if (nmolL <= seg.max + 1e-9 || seg.band === 'elevated') {
      const span = seg.max - seg.min
      const ratio =
        span > 0 ? Math.max(0, Math.min(1, (nmolL - seg.min) / span)) : 0
      const pct = seg.startPct + ratio * seg.widthPct
      return Math.max(1, Math.min(99, pct))
    }
  }
  return 99
}

const VITAMIN_B6_UNIT_OPTIONS: readonly {
  id: VitaminB6Unit
  label: string
}[] = [
  { id: 'ng_ml', label: 'ng/mL' },
  { id: 'ug_l', label: 'µg/L' },
  { id: 'nmol_l', label: 'nmol/L' },
]

function formatInputForUnit(val: number, unit: VitaminB6Unit): string {
  if (unit === 'nmol_l') return Number(val.toFixed(2)).toString()
  return Number(val.toFixed(2)).toString()
}

export default function VitaminB6Converter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<VitaminB6Unit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculateVitaminB6({ value, unit }),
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
          'Plasma Vitamin B6 (pyridoxal 5\'-phosphate, PLP) reference ranges vary across laboratories and assays (commonly < 20 nmol/L suggests deficiency, 20–30 nmol/L is borderline/marginal, and > 30 nmol/L—often ~30–150 nmol/L—is typically sufficient). Plasma PLP is influenced by systemic inflammation, alkaline phosphatase (ALP), alcohol intake, and recent supplementation. Long-term high-dose Vitamin B6 supplementation carries peripheral neuropathy risk; always consult a physician before supplementing.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          deficient_15nmol: '15 nmol/L (Deficiency Risk)',
          marginal_25nmol: '25 nmol/L (Borderline)',
          sufficient_15ng: '15 ng/mL (Sufficient)',
          sufficient_20ug: '20 µg/L (Sufficient)',
          elevated_200nmol: '200 nmol/L (Elevated)',
        } as Record<VitaminB6Preset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle:
          'Plasma Vitamin B6 (PLP) Unit Converter (ng/mL ↔ µg/L ↔ nmol/L)',
        unitLabel: 'Plasma PLP Input Unit',
        inputLabel: 'Plasma PLP Measured Value',
        inputHint:
          unit === 'ng_ml'
            ? `Valid range: ${MIN_VITAMIN_B6_NG_ML}–${MAX_VITAMIN_B6_NG_ML} ng/mL · 1 ng/mL = 1 µg/L ≈ ${VITAMIN_B6_NMOL_PER_NG_ML} nmol/L`
            : unit === 'ug_l'
              ? `Valid range: ${MIN_VITAMIN_B6_UG_L}–${MAX_VITAMIN_B6_UG_L} µg/L · 1 µg/L = 1 ng/mL ≈ ${VITAMIN_B6_NMOL_PER_NG_ML} nmol/L`
              : `Valid range: ${MIN_VITAMIN_B6_NMOL_L}–${MAX_VITAMIN_B6_NMOL_L} nmol/L · 1 nmol/L ≈ ${VITAMIN_B6_NG_ML_PER_NMOL.toFixed(4)} ng/mL`,
        resultsTitle: 'Converted Values & Reference Tier',
        factorLabels: {
          ng_ml: '1 µg/L = 1 ng/mL',
          ug_l: '1 ng/mL = 1 µg/L',
          nmol_l: `ng/mL × ${VITAMIN_B6_NMOL_PER_NG_ML}`,
        },
        spectrumTitle: 'Reference Scale (nmol/L, piecewise)',
        lowAlertTitle:
          data?.band === 'deficient'
            ? 'Deficiency-Suggestive Range (< 20 nmol/L)'
            : 'Borderline / Marginal Range (20 – 30 nmol/L)',
        lowAlertBody:
          data?.band === 'deficient'
            ? 'Plasma PLP below 20 nmol/L (< 4.94 ng/mL) commonly suggests Vitamin B6 deficiency, but acute or chronic inflammation (redistribution to tissues), elevated alkaline phosphatase (ALP), or alcohol use can falsely depress plasma PLP. Confirm clinically with a physician before starting supplements.'
            : 'Levels between 20 and 30 nmol/L (4.94–7.41 ng/mL) fall in a borderline/marginal zone. Inflammation, ALP activity, alcohol intake, and recent diet can shift plasma PLP; discuss evaluation and supplementation with a physician.',
        elevatedAlertTitle:
          'Elevated PLP Range (> 150 nmol/L) · Neuropathy Caution',
        elevatedAlertBody:
          'Levels above 150 nmol/L (> 37.07 ng/mL) commonly reflect recent Vitamin B6 supplementation. Prolonged high-dose Vitamin B6 intake (especially pyridoxine megadoses) can cause sensory peripheral neuropathy (numbness, tingling, paresthesia). Do not take high doses without medical supervision.',
        confoundersAndSafetyTitle:
          'Affected by Inflammation, ALP, Alcohol & Supplementation · Peripheral Neuropathy Risk',
        confoundersAndSafetyBody:
          'Plasma PLP decreases during acute/chronic inflammation (CRP elevation), rises or falls with alkaline phosphatase (ALP) abnormalities, is lowered by chronic alcohol consumption, and spikes quickly after B6 supplements. Long-term high-dose Vitamin B6 risks peripheral neuropathy—supplementation must follow medical advice. Reference intervals vary by laboratory and cannot replace medical judgment.',
        bands: {
          deficient: 'Deficiency Risk (< 20 nmol/L)',
          marginal: 'Borderline (20 – 30 nmol/L)',
          sufficient: 'Typically Sufficient (> 30 – 150 nmol/L)',
          elevated: 'Elevated / Supplemented (> 150 nmol/L)',
        } as Record<VitaminB6Band, string>,
        refSectionTitle: 'Common Plasma Vitamin B6 (PLP) Reference Tiers',
        refSectionSubtitle:
          'Common reference tiers treat < 20 nmol/L as suggesting deficiency, 20–30 nmol/L as borderline/marginal, and > 30 nmol/L (commonly ~30–150 nmol/L, or ~7.4–37 ng/mL) as typically sufficient. Exact reference limits vary across laboratories and assays—always verify against your lab report.',
        tableTitle: 'Plasma Vitamin B6 (PLP) Reference Tier Table',
        colCategory: 'Tier / Category',
        colNgMl: 'ng/mL',
        colUgL: 'µg/L',
        colNmolL: 'nmol/L',
        colNote: 'Clinical Context (Reference Only)',
        rowLabels: {
          deficient: 'Deficiency Risk',
          marginal: 'Borderline',
          sufficient: 'Sufficient Range',
          elevated: 'Elevated',
        } as Record<VitaminB6Band, string>,
        rowNotes: {
          deficient:
            '< 20.0 nmol/L (< 4.94 ng/mL); suggests Vitamin B6 depletion/deficiency, though inflammation, elevated ALP, or alcohol use can also lower plasma PLP.',
          marginal:
            '20.0 – 30.0 nmol/L (4.94 – 7.41 ng/mL); borderline/marginal status. Interpret alongside inflammatory markers, diet, and clinical symptoms.',
          sufficient:
            '> 30.0 – 150.0 nmol/L (> 7.41 – 37.07 ng/mL); generally considered sufficient in adults (laboratory upper limits vary).',
          elevated:
            '> 150.0 nmol/L (> 37.07 ng/mL); frequently seen with recent supplementation. Chronic high-dose B6 intake risks peripheral neuropathy—follow physician guidance.',
        } as Record<VitaminB6Band, string>,
        formulaSectionTitle: 'Conversion Basis & Clinical Caveats',
        caveats: [
          {
            title: 'Standard Conversion Factor (1 ng/mL = 1 µg/L ≈ 4.046 nmol/L)',
            desc: `Based on pyridoxal 5'-phosphate (PLP) molecular weight (~${VITAMIN_B6_MOLECULAR_WEIGHT} g/mol): 1 ng/mL = 1 µg/L ≈ ${VITAMIN_B6_NMOL_PER_NG_ML} nmol/L (exact ratio 1000/${VITAMIN_B6_MOLECULAR_WEIGHT} ≈ 4.0463), and inversely 1 nmol/L ≈ ${VITAMIN_B6_NG_ML_PER_NMOL.toFixed(4)} ng/mL (= µg/L).`,
          },
          {
            title: 'Inflammation & Alkaline Phosphatase (ALP) Effects',
            desc: 'Systemic inflammation shifts PLP from plasma into tissues and lowers measured plasma PLP despite unchanged total body stores. Serum ALP hydrolyzes PLP; abnormally high or low ALP (e.g., hepatobiliary disease or hypophosphatasia) alters plasma PLP levels.',
          },
          {
            title: 'Alcohol Intake & Recent Supplementation',
            desc: 'Chronic alcohol consumption impairs B6 metabolism and accelerates PLP degradation, whereas recent multivitamin or B-complex intake can rapidly elevate plasma PLP without reflecting long-term tissue status.',
          },
          {
            title: 'Peripheral Neuropathy Risk · Follow Physician Advice',
            desc: 'Long-term high-dose Vitamin B6 supplementation can cause sensory peripheral neuropathy (ataxia, numbness, tingling). Reference ranges vary by lab; results are for reference only and supplementation must be guided by a physician.',
          },
        ],
        reportTitle:
          'DevToolBox Plasma Vitamin B6 (PLP) Unit Conversion Report',
        reportResultPrefix: 'Converted Plasma Vitamin B6 (PLP)',
        reportBandPrefix: 'Reference Tier',
        reportBasisLine: `Conversion Basis: PLP MW ≈ ${VITAMIN_B6_MOLECULAR_WEIGHT} g/mol · 1 ng/mL = 1 µg/L ≈ ${VITAMIN_B6_NMOL_PER_NG_ML} nmol/L · 1 nmol/L ≈ ${VITAMIN_B6_NG_ML_PER_NMOL.toFixed(4)} ng/mL`,
        reportDisclaimer:
          'Disclaimer: Plasma PLP is affected by inflammation, alkaline phosphatase (ALP), alcohol intake, and recent supplementation. Long-term high-dose Vitamin B6 carries peripheral neuropathy risk; supplementation must follow medical advice. Reference ranges vary by lab; for reference only, cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported Vitamin B6 unit.',
          empty_value: 'Please enter a plasma PLP value.',
          invalid_value: 'Please enter a valid numeric Vitamin B6 value.',
          non_positive_value: 'Vitamin B6 value must be greater than 0.',
          value_out_of_range: `Vitamin B6 must be between ${MIN_VITAMIN_B6_NG_ML}–${MAX_VITAMIN_B6_NG_ML} ng/mL (${MIN_VITAMIN_B6_UG_L}–${MAX_VITAMIN_B6_UG_L} µg/L, ${MIN_VITAMIN_B6_NMOL_L}–${MAX_VITAMIN_B6_NMOL_L} nmol/L).`,
        } as Record<VitaminB6ErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の診断に代わるものではありません・基準範囲は検査機関により異なります',
        disclaimerBody:
          '血漿ビタミン B6（ピリドキサール 5\'-リン酸、PLP）の基準範囲は検査機関により異なります（一般的目安として < 20 nmol/L で欠乏示唆、20–30 nmol/L で境界域、> 30 nmol/L・多くは約 30–150 nmol/L で概ね充足）。PLP 値は炎症、アルカリホスファターゼ（ALP）、飲酒、直近のサプリ摂取の影響を受けます。また高用量の長期摂取には末梢神経障害リスクがあるため、補充は必ず医師の指示に従ってください。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          deficient_15nmol: '15 nmol/L（欠乏示唆）',
          marginal_25nmol: '25 nmol/L（境界域）',
          sufficient_15ng: '15 ng/mL（概ね充足）',
          sufficient_20ug: '20 µg/L（概ね充足）',
          elevated_200nmol: '200 nmol/L（高値例）',
        } as Record<VitaminB6Preset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle:
          '血漿ビタミン B6（PLP）単位換算（ng/mL ↔ µg/L ↔ nmol/L）',
        unitLabel: '血漿 PLP 入力単位',
        inputLabel: '血漿 PLP 実測値',
        inputHint:
          unit === 'ng_ml'
            ? `有効範囲: ${MIN_VITAMIN_B6_NG_ML}–${MAX_VITAMIN_B6_NG_ML} ng/mL · 1 ng/mL = 1 µg/L ≈ ${VITAMIN_B6_NMOL_PER_NG_ML} nmol/L`
            : unit === 'ug_l'
              ? `有効範囲: ${MIN_VITAMIN_B6_UG_L}–${MAX_VITAMIN_B6_UG_L} µg/L · 1 µg/L = 1 ng/mL ≈ ${VITAMIN_B6_NMOL_PER_NG_ML} nmol/L`
              : `有効範囲: ${MIN_VITAMIN_B6_NMOL_L}–${MAX_VITAMIN_B6_NMOL_L} nmol/L · 1 nmol/L ≈ ${VITAMIN_B6_NG_ML_PER_NMOL.toFixed(4)} ng/mL`,
        resultsTitle: '換算結果と参考区分',
        factorLabels: {
          ng_ml: '1 µg/L = 1 ng/mL',
          ug_l: '1 ng/mL = 1 µg/L',
          nmol_l: `ng/mL × ${VITAMIN_B6_NMOL_PER_NG_ML}`,
        },
        spectrumTitle: '参考スケール (nmol/L・区間分割)',
        lowAlertTitle:
          data?.band === 'deficient'
            ? '欠乏示唆域（< 20 nmol/L）'
            : '境界域（20 – 30 nmol/L）',
        lowAlertBody:
          data?.band === 'deficient'
            ? '20 nmol/L（約 4.94 ng/mL）未満はビタミン B6 欠乏を示唆しますが、炎症による組織移行、ALP 高値、飲酒などでも見かけ上低下します。自己判断で補充せず医師にご相談ください。'
            : '20–30 nmol/L（4.94–7.41 ng/mL）は境界域の目安です。炎症・ALP 活性・飲酒・食事の影響を受けるため、評価や補充の要否は医師と相談してください。',
        elevatedAlertTitle:
          '高値域（> 150 nmol/L）・過剰摂取による末梢神経障害に注意',
        elevatedAlertBody:
          '150 nmol/L（> 37.07 ng/mL）を超える値は直近のビタミン B6 サプリメント摂取後に多くみられます。高用量の長期摂取は感覚性末梢神経障害（しびれ・異常感覚など）を引き起こすおそれがあるため、必ず医師の指導下で管理してください。',
        confoundersAndSafetyTitle:
          '炎症・ALP・飲酒・直近補充の影響と末梢神経障害リスク（医師指導必須）',
        confoundersAndSafetyBody:
          '血漿 PLP は急性・慢性炎症で低下し、アルカリホスファターゼ（ALP）異常や飲酒でも変動し、直近のサプリ摂取で急上昇します。長期大量摂取は末梢神経障害リスクを伴うため補充は医師の指示に従ってください。基準範囲は検査機関により異なり、本ツールは医師の判断に代わるものではありません。',
        bands: {
          deficient: '欠乏示唆域（< 20 nmol/L）',
          marginal: '境界域（20 – 30 nmol/L）',
          sufficient: '概ね充足域（> 30 – 150 nmol/L）',
          elevated: '高値域（> 150 nmol/L）',
        } as Record<VitaminB6Band, string>,
        refSectionTitle: '血漿ビタミン B6（PLP）の一般的な参考区分と対照表',
        refSectionSubtitle:
          '一般的な参考区分では < 20 nmol/L が欠乏示唆、20–30 nmol/L が境界域、> 30 nmol/L（多くは約 30–150 nmol/L、7.41–37.07 ng/mL）が概ね充足とされます。実際の基準範囲は検査機関により異なります。',
        tableTitle: '血漿ビタミン B6（PLP）参考区分対照表',
        colCategory: '参考区分',
        colNgMl: 'ng/mL',
        colUgL: 'µg/L',
        colNmolL: 'nmol/L',
        colNote: '補足説明（参考用）',
        rowLabels: {
          deficient: '欠乏示唆',
          marginal: '境界域',
          sufficient: '概ね充足',
          elevated: '高値域',
        } as Record<VitaminB6Band, string>,
        rowNotes: {
          deficient:
            '< 20.0 nmol/L（< 4.94 ng/mL）。ビタミン B6 欠乏を示唆しますが、炎症・ALP 上昇・飲酒による低下も鑑別が必要です。',
          marginal:
            '20.0 – 30.0 nmol/L（4.94 – 7.41 ng/mL）。境界域の目安。炎症指標や食事内容・症状とあわせて解釈してください。',
          sufficient:
            '> 30.0 – 150.0 nmol/L（> 7.41 – 37.07 ng/mL）。成人では概ね充足とされる一般的な範囲（上限は検査機関により異なります）。',
          elevated:
            '> 150.0 nmol/L（> 37.07 ng/mL）。直近のサプリ摂取などでみられます。長期大量摂取は末梢神経障害リスクがあるため医師にご相談ください。',
        } as Record<VitaminB6Band, string>,
        formulaSectionTitle: '換算係数口径と臨床上の注意点',
        caveats: [
          {
            title: '標準的な臨床換算係数口径（4.046）',
            desc: `PLP 分子量（約 ${VITAMIN_B6_MOLECULAR_WEIGHT} g/mol）に基づき、1 ng/mL = 1 µg/L ≈ ${VITAMIN_B6_NMOL_PER_NG_ML} nmol/L（厳密比 1000/${VITAMIN_B6_MOLECULAR_WEIGHT} ≈ 4.0463）、逆換算 1 nmol/L ≈ ${VITAMIN_B6_NG_ML_PER_NMOL.toFixed(4)} ng/mL（= µg/L）を採用しています。`,
          },
          {
            title: '炎症・アルカリホスファターゼ（ALP）の影響',
            desc: '炎症反応（CRP 上昇時など）では PLP が組織へ移行し血漿値が低下します。また ALP は PLP を分解するため、ALP 高値や低ホスファターゼ症でも血漿 PLP 値が変動します。',
          },
          {
            title: '飲酒・直近のサプリメント摂取による変動',
            desc: '習慣的な飲酒は B6 代謝を阻害し PLP 値を下げやすく、反対にマルチビタミン等の直近摂取は長期貯蔵量と無関係に血漿値を上昇させることがあります。',
          },
          {
            title: '長期高用量による末梢神経障害リスク・医師指導必須',
            desc: 'ビタミン B6 の長期間・高用量摂取は感覚性末梢神経障害（手足のしびれ・運動失調など）を引き起こすおそれがあります。基準範囲は検査機関により異なり、補充は必ず医師の指示に従ってください。',
          },
        ],
        reportTitle: 'DevToolBox 血漿ビタミン B6（PLP）単位換算レポート',
        reportResultPrefix: '換算結果（血漿ビタミン B6 / PLP）',
        reportBandPrefix: '参考区分',
        reportBasisLine: `換算係数口径: PLP 分子量 ≈ ${VITAMIN_B6_MOLECULAR_WEIGHT} g/mol · 1 ng/mL = 1 µg/L ≈ ${VITAMIN_B6_NMOL_PER_NG_ML} nmol/L · 1 nmol/L ≈ ${VITAMIN_B6_NG_ML_PER_NMOL.toFixed(4)} ng/mL`,
        reportDisclaimer:
          '免責事項: 血漿 PLP は炎症・ALP・飲酒・直近補充の影響を受け、長期高用量のビタミン B6 摂取には末梢神経障害リスクがあるため補充は医師の指導が必要です。基準範囲は検査機関により異なり、医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応のビタミン B6 単位です。',
          empty_value: '血漿 PLP の値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_VITAMIN_B6_NG_ML}–${MAX_VITAMIN_B6_NG_ML} ng/mL（${MIN_VITAMIN_B6_UG_L}–${MAX_VITAMIN_B6_UG_L} µg/L、${MIN_VITAMIN_B6_NMOL_L}–${MAX_VITAMIN_B6_NMOL_L} nmol/L）です。`,
        } as Record<VitaminB6ErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 参考区间因实验室而异',
      disclaimerBody:
        '血浆维生素 B6（吡哆醛-5-磷酸，PLP）参考区间因实验室与检测方法而异（常见参考：< 20 nmol/L 提示缺乏、20–30 nmol/L 临界、> 30 nmol/L 多属充足，成人常见区间约 30–150 nmol/L）。PLP 受炎症、碱性磷酸酶（ALP）、饮酒与近期补充影响大；大剂量长期补充维生素 B6 有周围神经病变风险，补充须遵医嘱。本结果仅供参考，不能替代医生判断。',
      presetsLabel: '快捷预设',
      presetNames: {
        deficient_15nmol: '15 nmol/L（提示缺乏）',
        marginal_25nmol: '25 nmol/L（临界区间）',
        sufficient_15ng: '15 ng/mL（多属充足）',
        sufficient_20ug: '20 µg/L（多属充足）',
        elevated_200nmol: '200 nmol/L（明显偏高）',
      } as Record<VitaminB6Preset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle:
        '血浆维生素 B6（PLP）三单位双向换算（ng/mL ↔ µg/L ↔ nmol/L）',
      unitLabel: '血浆 PLP 输入单位',
      inputLabel: '血浆 PLP 实测值',
      inputHint:
        unit === 'ng_ml'
          ? `有效范围：${MIN_VITAMIN_B6_NG_ML}–${MAX_VITAMIN_B6_NG_ML} ng/mL · 1 ng/mL = 1 µg/L ≈ ${VITAMIN_B6_NMOL_PER_NG_ML} nmol/L`
          : unit === 'ug_l'
            ? `有效范围：${MIN_VITAMIN_B6_UG_L}–${MAX_VITAMIN_B6_UG_L} µg/L · 1 µg/L = 1 ng/mL ≈ ${VITAMIN_B6_NMOL_PER_NG_ML} nmol/L`
            : `有效范围：${MIN_VITAMIN_B6_NMOL_L}–${MAX_VITAMIN_B6_NMOL_L} nmol/L · 1 nmol/L ≈ ${VITAMIN_B6_NG_ML_PER_NMOL.toFixed(4)} ng/mL`,
      resultsTitle: '换算结果与参考分级定位',
      factorLabels: {
        ng_ml: '1 µg/L = 1 ng/mL',
        ug_l: '1 ng/mL = 1 µg/L',
        nmol_l: `ng/mL × ${VITAMIN_B6_NMOL_PER_NG_ML}`,
      },
      spectrumTitle: '参考刻度 (nmol/L·分段刻度)',
      lowAlertTitle:
        data?.band === 'deficient'
          ? '缺乏提示区间（< 20 nmol/L）'
          : '临界参考区间（20 – 30 nmol/L）',
      lowAlertBody:
        data?.band === 'deficient'
          ? '低于 20 nmol/L（约 4.94 ng/mL）常提示维生素 B6 缺乏风险，但急性/慢性炎症（PLP 向组织转移）、碱性磷酸酶（ALP）升高或长期饮酒亦可拉低血浆 PLP。不能单独据此确诊，切勿自行盲目大剂量补充，须由医生综合评估。'
          : '20–30 nmol/L（4.94–7.41 ng/mL）属于临界或边缘不足区间，易受炎症、ALP 水平、饮酒及近期膳食影响。如需调整膳食或补充，请先咨询医生。',
      elevatedAlertTitle: '明显偏高区间（> 150 nmol/L）· 警惕周围神经病变风险',
      elevatedAlertBody:
        '高于 150 nmol/L（> 37.07 ng/mL）多见于近期服用维生素 B6 或复合 B 族补充剂。需特别注意：大剂量长期补充维生素 B6 存在感觉性周围神经病变风险（如肢端麻木、刺痛、感觉异常或步态不稳），补充剂量与疗程必须严格遵医嘱。',
      confoundersAndSafetyTitle:
        '受炎症、碱性磷酸酶、饮酒与近期补充影响 · 长期大剂量有周围神经病变风险',
      confoundersAndSafetyBody:
        '血浆 PLP 易受急慢性炎症、血清碱性磷酸酶（ALP）活性变化、饮酒及近期补充剂影响；大剂量长期补充维生素 B6 有周围神经病变风险，补充须遵医嘱。各实验室参考区间存在差异，本结果仅供参考，不能替代医生判断。',
      bands: {
        deficient: '缺乏提示区间（< 20 nmol/L）',
        marginal: '临界参考区间（20 – 30 nmol/L）',
        sufficient: '多属充足区间（> 30 – 150 nmol/L）',
        elevated: '明显偏高区间（> 150 nmol/L）',
      } as Record<VitaminB6Band, string>,
      refSectionTitle: '血浆维生素 B6（PLP）常见参考分级与对照表',
      refSectionSubtitle:
        '常见参考分级以 < 20 nmol/L 提示缺乏、20–30 nmol/L 为临界、> 30 nmol/L（成人常见参考区间约 30–150 nmol/L，即约 7.41–37.07 ng/mL）多属充足；不同实验室与检测方法参考区间存在差异，请以化验单为准。',
      tableTitle: '血浆维生素 B6（PLP）常见参考分级对照表',
      colCategory: '参考分级',
      colNgMl: 'ng/mL',
      colUgL: 'µg/L',
      colNmolL: 'nmol/L',
      colNote: '临床提示（仅供参考）',
      rowLabels: {
        deficient: '提示缺乏',
        marginal: '临界区间',
        sufficient: '多属充足',
        elevated: '明显偏高',
      } as Record<VitaminB6Band, string>,
      rowNotes: {
        deficient:
          '< 20.0 nmol/L（< 4.94 ng/mL），提示维生素 B6 缺乏风险，但须排除炎症、ALP 升高或饮酒引起的假性偏低，不能单独确诊。',
        marginal:
          '20.0 – 30.0 nmol/L（4.94 – 7.41 ng/mL），属于临界/边缘区间，易受炎症、饮食及饮酒等因素波动影响。',
        sufficient:
          '> 30.0 – 150.0 nmol/L（> 7.41 – 37.07 ng/mL），成人多属充足参考区间（各实验室上限有所差异）。',
        elevated:
          '> 150.0 nmol/L（> 37.07 ng/mL），常与近期补充有关；大剂量长期补充维生素 B6 有周围神经病变风险，补充须遵医嘱。',
      } as Record<VitaminB6Band, string>,
      formulaSectionTitle: '换算系数口径与临床注意事项',
      caveats: [
        {
          title: '换算系数口径（1 ng/mL = 1 µg/L ≈ 4.046 nmol/L）',
          desc: `按吡哆醛-5-磷酸（PLP）分子量约 ${VITAMIN_B6_MOLECULAR_WEIGHT} g/mol 取临床常用换算系数：1 ng/mL = 1 µg/L ≈ ${VITAMIN_B6_NMOL_PER_NG_ML} nmol/L（理论比值 1000/${VITAMIN_B6_MOLECULAR_WEIGHT} ≈ 4.0463）；反向 1 nmol/L ≈ ${VITAMIN_B6_NG_ML_PER_NMOL.toFixed(4)} ng/mL（= µg/L）。`,
        },
        {
          title: '受炎症与碱性磷酸酶（ALP）影响',
          desc: '急慢性炎症（如 CRP 升高）会促使 PLP 向组织转移，导致血浆 PLP 假性偏低；碱性磷酸酶（ALP）参与 PLP 水解，肝胆疾病或低磷酸酯酶症等 ALP 异常状态也会明显干扰血浆 PLP 水平。',
        },
        {
          title: '受饮酒与近期补充影响',
          desc: '长期饮酒会干扰维生素 B6 代谢并加速 PLP 分解使数值偏低；而近期服用复合维生素或 B6 补充剂可在短期内明显拉高血浆 PLP，未必反映长期组织储备。',
        },
        {
          title: '大剂量长期补充有周围神经病变风险 · 须遵医嘱',
          desc: '长期大剂量补充维生素 B6 可导致感觉性周围神经病变（肢体麻木、刺痛、共济失调等）。各实验室参考区间因方法学而异，本工具仅供参考，不能替代医生判断，补充须遵医嘱。',
        },
      ],
      reportTitle: 'DevToolBox 血浆维生素 B6（PLP）单位换算报告',
      reportResultPrefix: '血浆维生素 B6（PLP）换算结果',
      reportBandPrefix: '参考分级定位',
      reportBasisLine: `换算系数口径：PLP 分子量 ≈ ${VITAMIN_B6_MOLECULAR_WEIGHT} g/mol · 1 ng/mL = 1 µg/L ≈ ${VITAMIN_B6_NMOL_PER_NG_ML} nmol/L · 1 nmol/L ≈ ${VITAMIN_B6_NG_ML_PER_NMOL.toFixed(4)} ng/mL`,
      reportDisclaimer:
        '免责声明：血浆 PLP 受炎症、碱性磷酸酶（ALP）、饮酒与近期补充影响，大剂量长期补充维生素 B6 有周围神经病变风险，补充须遵医嘱。参考区间因实验室而异，仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的维生素 B6 单位。',
        empty_value: '请输入血浆 PLP 数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '血浆 PLP 数值必须大于 0。',
        value_out_of_range: `请输入有效范围：${MIN_VITAMIN_B6_NG_ML}–${MAX_VITAMIN_B6_NG_ML} ng/mL（${MIN_VITAMIN_B6_UG_L}–${MAX_VITAMIN_B6_UG_L} µg/L，${MIN_VITAMIN_B6_NMOL_L}–${MAX_VITAMIN_B6_NMOL_L} nmol/L）。`,
      } as Record<VitaminB6ErrorCode, string>,
    }
  }, [language, unit, data?.band])

  const handleUnitSwitch = (nextUnit: VitaminB6Unit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertVitaminB6(parsed, unit, nextUnit)
      setValue(formatInputForUnit(converted, nextUnit))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: VitaminB6Preset) => {
    setUnit(preset.unit)
    setValue(preset.value)
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
  }

  const gaugePct = useMemo(() => {
    if (!data) return 0
    return computeGaugePct(data.rawNmolL)
  }, [data])

  const reportText = useMemo(() => {
    if (!data) return ''
    return [
      ui.reportTitle,
      '------------------------------',
      `${ui.reportResultPrefix}:`,
      `  ng/mL:  ${data.ngMl.toFixed(2)} ng/mL`,
      `  µg/L:   ${data.ugL.toFixed(2)} µg/L`,
      `  nmol/L: ${data.nmolL.toFixed(2)} nmol/L`,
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
                {VITAMIN_B6_UNIT_OPTIONS.map(opt => (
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
                htmlFor="vitamin-b6-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="vitamin-b6-value-input"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {VITAMIN_B6_UNIT_OPTIONS.find(u => u.id === unit)?.label}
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
                      unit === 'ng_ml'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      ng/mL
                    </div>
                    <div className="mt-1 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.ngMl.toFixed(2)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.ng_ml}
                    </div>
                  </div>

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
                      {data.ugL.toFixed(2)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.ug_l}
                    </div>
                  </div>

                  <div
                    className={`rounded-xl border p-3.5 ${
                      unit === 'nmol_l'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      nmol/L
                    </div>
                    <div className="mt-1 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.nmolL.toFixed(2)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.nmol_l}
                    </div>
                  </div>
                </div>

                {/* Spectrum Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                    <span>{ui.spectrumTitle}</span>
                    <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                      {data.nmolL.toFixed(2)} nmol/L ({data.ngMl.toFixed(2)} ng/mL ·{' '}
                      {data.ugL.toFixed(2)} µg/L)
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
                {data.isDeficiencyOrMarginal && (
                  <div
                    className={`flex items-start gap-2.5 rounded-lg border p-3 text-xs ${
                      data.band === 'deficient'
                        ? 'border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/35 text-rose-800 dark:text-rose-200'
                        : 'border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35 text-amber-800 dark:text-amber-200'
                    }`}
                  >
                    <AlertTriangle
                      className={`w-4 h-4 flex-shrink-0 mt-0.5 ${
                        data.band === 'deficient'
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    />
                    <div className="space-y-0.5">
                      <div className="font-semibold">{ui.lowAlertTitle}</div>
                      <p className="leading-relaxed">{ui.lowAlertBody}</p>
                    </div>
                  </div>
                )}

                {data.isElevatedRange && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/35 p-3 text-xs text-sky-800 dark:text-sky-200">
                    <AlertTriangle className="w-4 h-4 text-sky-600 dark:text-sky-400 flex-shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <div className="font-semibold">
                        {ui.elevatedAlertTitle}
                      </div>
                      <p className="leading-relaxed">{ui.elevatedAlertBody}</p>
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/25 p-3 text-xs text-amber-800 dark:text-amber-200">
                  <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <div className="font-semibold">
                      {ui.confoundersAndSafetyTitle}
                    </div>
                    <p className="leading-relaxed">
                      {ui.confoundersAndSafetyBody}
                    </p>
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
                    <th className="py-2 pr-3 font-medium">{ui.colNgMl}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colUgL}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colNmolL}</th>
                    <th className="py-2 font-medium">{ui.colNote}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                  {VITAMIN_B6_REFERENCE_RANGES.map(row => {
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
                          {row.ngMlRange}
                        </td>
                        <td className="py-2.5 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                          {row.ugLRange}
                        </td>
                        <td className="py-2.5 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                          {row.nmolLRange}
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
