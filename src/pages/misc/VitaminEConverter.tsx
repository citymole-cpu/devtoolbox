import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  MAX_VITAMIN_E_MG_DL,
  MAX_VITAMIN_E_MG_L,
  MAX_VITAMIN_E_UMOL_L,
  MIN_VITAMIN_E_MG_DL,
  MIN_VITAMIN_E_MG_L,
  MIN_VITAMIN_E_UMOL_L,
  VITAMIN_E_MARKED_LOW_MAX_MG_L,
  VITAMIN_E_MG_L_PER_MG_DL,
  VITAMIN_E_MG_L_PER_UMOL,
  VITAMIN_E_MILD_HIGH_MAX_MG_L,
  VITAMIN_E_MOLECULAR_WEIGHT,
  VITAMIN_E_NORMAL_HIGH_MG_L,
  VITAMIN_E_NORMAL_LOW_MG_L,
  VITAMIN_E_REFERENCE_RANGES,
  VITAMIN_E_UMOL_PER_MG_DL,
  VITAMIN_E_UMOL_PER_MG_L,
  convertVitaminE,
  parseAndCalculateVitaminE,
  type VitaminEBand,
  type VitaminEErrorCode,
  type VitaminEUnit,
} from '../../lib/vitaminEConverter'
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

interface VitaminEPreset {
  id:
    | 'marked_low_2_2mg'
    | 'low_4_2mg'
    | 'normal_12mg'
    | 'normal_1_5mgdl'
    | 'high_80umol'
  unit: VitaminEUnit
  value: string
}

const PRESETS: readonly VitaminEPreset[] = [
  { id: 'marked_low_2_2mg', unit: 'mg_l', value: '2.2' },
  { id: 'low_4_2mg', unit: 'mg_l', value: '4.2' },
  { id: 'normal_12mg', unit: 'mg_l', value: '12' },
  { id: 'normal_1_5mgdl', unit: 'mg_dl', value: '1.5' },
  { id: 'high_80umol', unit: 'umol_l', value: '80' },
] as const

const DEFAULT_PRESET = PRESETS[2]

const BAND_BADGE_COLORS: Record<VitaminEBand, string> = {
  marked_low:
    'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900/40 dark:text-rose-300 dark:border-rose-800',
  low:
    'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800',
  normal:
    'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800',
  mild_high:
    'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800',
  marked_high:
    'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900/40 dark:text-rose-300 dark:border-rose-800',
}

interface SpectrumSegment {
  band: VitaminEBand
  min: number
  max: number
  startPct: number
  widthPct: number
  color: string
  title: string
}

const SPECTRUM_MAX_DISPLAY_MG_L = 45

const SPECTRUM_SEGMENTS: readonly SpectrumSegment[] = [
  {
    band: 'marked_low',
    min: MIN_VITAMIN_E_MG_L,
    max: VITAMIN_E_MARKED_LOW_MAX_MG_L,
    startPct: 0,
    widthPct: 16,
    color: 'bg-rose-500',
    title: '< 3.0 mg/L',
  },
  {
    band: 'low',
    min: VITAMIN_E_MARKED_LOW_MAX_MG_L,
    max: VITAMIN_E_NORMAL_LOW_MG_L,
    startPct: 16,
    widthPct: 14,
    color: 'bg-amber-400',
    title: '3.0 – < 5.0 mg/L',
  },
  {
    band: 'normal',
    min: VITAMIN_E_NORMAL_LOW_MG_L,
    max: VITAMIN_E_NORMAL_HIGH_MG_L,
    startPct: 30,
    widthPct: 36,
    color: 'bg-emerald-500',
    title: '5.0 – 20.0 mg/L',
  },
  {
    band: 'mild_high',
    min: VITAMIN_E_NORMAL_HIGH_MG_L,
    max: VITAMIN_E_MILD_HIGH_MAX_MG_L,
    startPct: 66,
    widthPct: 17,
    color: 'bg-amber-400',
    title: '> 20.0 – 30.0 mg/L',
  },
  {
    band: 'marked_high',
    min: VITAMIN_E_MILD_HIGH_MAX_MG_L,
    max: SPECTRUM_MAX_DISPLAY_MG_L,
    startPct: 83,
    widthPct: 17,
    color: 'bg-rose-500',
    title: '> 30.0 mg/L',
  },
] as const

const SPECTRUM_TICKS: readonly { pct: number; label: string }[] = [
  { pct: 0, label: '0.1' },
  { pct: 16, label: '3' },
  { pct: 30, label: '5' },
  { pct: 66, label: '20' },
  { pct: 83, label: '30' },
  { pct: 100, label: '45+' },
]

function computeGaugePct(mgL: number): number {
  for (const seg of SPECTRUM_SEGMENTS) {
    if (mgL <= seg.max + 1e-9 || seg.band === 'marked_high') {
      const span = seg.max - seg.min
      const ratio =
        span > 0 ? Math.max(0, Math.min(1, (mgL - seg.min) / span)) : 0
      const pct = seg.startPct + ratio * seg.widthPct
      return Math.max(1, Math.min(99, pct))
    }
  }
  return 99
}

const VITAMIN_E_UNIT_OPTIONS: readonly {
  id: VitaminEUnit
  label: string
}[] = [
  { id: 'mg_l', label: 'mg/L' },
  { id: 'mg_dl', label: 'mg/dL' },
  { id: 'umol_l', label: 'µmol/L' },
]

function formatInputForUnit(val: number, unit: VitaminEUnit): string {
  if (unit === 'mg_l') return Number(val.toFixed(2)).toString()
  if (unit === 'mg_dl') return Number(val.toFixed(3)).toString()
  return Number(val.toFixed(3)).toString()
}

export default function VitaminEConverter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<VitaminEUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculateVitaminE({ value, unit }),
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
          'Serum Vitamin E (α-tocopherol) reference ranges vary across laboratories and age groups (commonly ~5–20 mg/L or 0.5–2.0 mg/dL in adults). Because Vitamin E travels in blood lipoproteins, serum levels fluctuate with blood lipids and are often interpreted using the Vitamin E / total lipids ratio. High-dose supplementation carries a bleeding risk—always consult a physician.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          marked_low_2_2mg: '2.2 mg/L (Markedly Low)',
          low_4_2mg: '4.2 mg/L (Low)',
          normal_12mg: '12 mg/L (Normal)',
          normal_1_5mgdl: '1.5 mg/dL (Normal)',
          high_80umol: '80 µmol/L (High)',
        } as Record<VitaminEPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle:
          'Vitamin E (α-Tocopherol) Converter (mg/L ↔ mg/dL ↔ µmol/L)',
        unitLabel: 'Serum Vitamin E Input Unit',
        inputLabel: 'Serum Vitamin E Value',
        inputHint:
          unit === 'mg_l'
            ? `Valid range: ${MIN_VITAMIN_E_MG_L}–${MAX_VITAMIN_E_MG_L} mg/L · 1 mg/L ≈ ${VITAMIN_E_UMOL_PER_MG_L} µmol/L`
            : unit === 'mg_dl'
              ? `Valid range: ${MIN_VITAMIN_E_MG_DL}–${MAX_VITAMIN_E_MG_DL} mg/dL · 1 mg/dL = ${VITAMIN_E_MG_L_PER_MG_DL} mg/L ≈ ${VITAMIN_E_UMOL_PER_MG_DL} µmol/L`
              : `Valid range: ${MIN_VITAMIN_E_UMOL_L}–${MAX_VITAMIN_E_UMOL_L} µmol/L · 1 µmol/L ≈ ${VITAMIN_E_MG_L_PER_UMOL.toFixed(4)} mg/L`,
        resultsTitle: 'Converted Values & Reference Tier',
        factorLabels: {
          mg_l: `1 mg/dL = 10 mg/L`,
          mg_dl: `mg/L × 0.1`,
          umol_l: `mg/L × ${VITAMIN_E_UMOL_PER_MG_L}`,
        },
        spectrumTitle: 'Reference Scale (mg/L, piecewise)',
        lowAlertTitle:
          data?.band === 'marked_low'
            ? 'Markedly Low Serum Vitamin E (< 3.0 mg/L)'
            : 'Below Typical Adult Range (3.0 – < 5.0 mg/L)',
        lowAlertBody:
          'Low serum α-tocopherol may reflect fat malabsorption, cholestatic liver disease, inadequate intake, or low circulating lipids (hypolipidemia). A physician should interpret this alongside blood lipids (Vitamin E / total lipids ratio) before recommending supplementation.',
        mildHighAlertTitle: 'Mildly Elevated (> 20.0 – 30.0 mg/L)',
        mildHighAlertBody:
          'Values above 20 mg/L can occur with hyperlipidemia (elevated cholesterol/triglycerides) or moderate supplement intake. Interpret alongside fasting blood lipids and supplement history.',
        markedHighAlertTitle:
          'Markedly Elevated (> 30.0 mg/L) · Bleeding Risk Warning',
        markedHighAlertBody:
          'High-dose Vitamin E supplementation increases bleeding risk (especially when taking anticoagulants such as warfarin or antiplatelet drugs like aspirin) and may interfere with Vitamin K. Do not self-supplement high doses; consult your physician.',
        lipidAndSafetyTitle: 'Blood Lipid Fluctuation & Bleeding Risk Caveat',
        lipidAndSafetyBody:
          'Serum Vitamin E fluctuates directly with circulating lipid levels—evaluating the Vitamin E / total lipids ratio is often more reliable than serum α-tocopherol alone. High-dose supplementation carries bleeding risk and requires medical supervision; reference ranges vary by lab.',
        bands: {
          marked_low: 'Markedly Low (< 3.0 mg/L)',
          low: 'Low (3.0 – < 5.0 mg/L)',
          normal: 'Common Reference (5.0 – 20.0 mg/L)',
          mild_high: 'Mildly Elevated (> 20.0 – 30.0 mg/L)',
          marked_high: 'Markedly Elevated (> 30.0 mg/L)',
        } as Record<VitaminEBand, string>,
        refSectionTitle: 'Common Serum Vitamin E Reference Tiers',
        refSectionSubtitle:
          'Common adult serum α-tocopherol reference intervals are roughly 5–20 mg/L (0.5–2.0 mg/dL, ~11.61–46.44 µmol/L), while children may have lower limits. Reference ranges vary by laboratory and assay; always follow your lab report.',
        tableTitle: 'Serum Vitamin E (α-Tocopherol) Reference Tier Table',
        colCategory: 'Tier / Category',
        colMgL: 'mg/L',
        colMgDl: 'mg/dL',
        colUmolL: 'µmol/L',
        colNote: 'Clinical Context (Reference Only)',
        rowLabels: {
          marked_low: 'Markedly Low',
          low: 'Low',
          normal: 'Common Reference',
          mild_high: 'Mildly Elevated',
          marked_high: 'Markedly Elevated',
        } as Record<VitaminEBand, string>,
        rowNotes: {
          marked_low:
            'Below ~3.0 mg/L (~6.97 µmol/L); suggests possible deficiency, fat malabsorption, or severe hypolipidemia. Must be evaluated by a physician.',
          low: '3.0 – < 5.0 mg/L (0.30 – < 0.50 mg/dL); borderline/low in adults (may be normal in infants/children or low-lipid states). Check Vitamin E / total lipids ratio.',
          normal:
            'Common adult reference range (~5–20 mg/L or 0.5–2.0 mg/dL); exact cutoffs vary across laboratories. Hyperlipidemia can mask true low tissue status.',
          mild_high:
            '> 20.0 – 30.0 mg/L (> 2.00 – 3.00 mg/dL); often seen with elevated blood lipids or dietary supplement use. Review lipid panel and supplements with a clinician.',
          marked_high:
            '> 30.0 mg/L (> 3.00 mg/dL); commonly associated with high-dose supplementation. High doses carry bleeding risk; seek medical advice and avoid self-dosing.',
        } as Record<VitaminEBand, string>,
        formulaSectionTitle: 'Conversion Basis & Clinical Caveats',
        caveats: [
          {
            title: 'Standard Clinical Conversion Factor (2.322)',
            desc: `Based on α-tocopherol molecular weight (~${VITAMIN_E_MOLECULAR_WEIGHT} g/mol): 1 mg/L ≈ ${VITAMIN_E_UMOL_PER_MG_L} µmol/L (exact ratio 1000/${VITAMIN_E_MOLECULAR_WEIGHT} ≈ 2.3217), 1 mg/dL = 10 mg/L ≈ ${VITAMIN_E_UMOL_PER_MG_DL} µmol/L, and inversely 1 µmol/L ≈ ${VITAMIN_E_MG_L_PER_UMOL.toFixed(4)} mg/L.`,
          },
          {
            title: 'Fluctuates with Blood Lipids (Vitamin E / Total Lipids)',
            desc: 'α-Tocopherol is transported by plasma lipoproteins. Hyperlipidemia raises serum Vitamin E levels and can mask deficiency, while hypolipidemia lowers them; clinicians often calculate the Vitamin E / total lipids ratio.',
          },
          {
            title: 'High-Dose Bleeding Risk · Medical Supervision Required',
            desc: 'Excessive Vitamin E supplementation increases bleeding risk (including hemorrhagic risk when combined with anticoagulants or antiplatelet agents). Always take supplements under a physician’s guidance.',
          },
          {
            title: 'Reference Ranges Vary by Lab · Reference Only',
            desc: 'Reference intervals (commonly ~5–20 mg/L) differ by laboratory, method, and age group. This tool provides unit conversion for reference only and cannot replace medical judgment.',
          },
        ],
        reportTitle:
          'DevToolBox Serum Vitamin E (α-Tocopherol) Conversion Report',
        reportResultPrefix: 'Converted Serum Vitamin E (α-Tocopherol)',
        reportBandPrefix: 'Reference Tier',
        reportBasisLine: `Conversion Basis: α-Tocopherol MW ≈ ${VITAMIN_E_MOLECULAR_WEIGHT} g/mol · 1 mg/L ≈ ${VITAMIN_E_UMOL_PER_MG_L} µmol/L · 1 mg/dL = 10 mg/L ≈ ${VITAMIN_E_UMOL_PER_MG_DL} µmol/L`,
        reportDisclaimer:
          'Disclaimer: Serum Vitamin E fluctuates with blood lipids (interpret with Vitamin E / total lipids ratio); high-dose supplementation carries bleeding risk and requires medical advice. Reference ranges vary by lab; for reference only, cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported Vitamin E unit.',
          empty_value: 'Please enter a serum Vitamin E value.',
          invalid_value: 'Please enter a valid numeric Vitamin E value.',
          non_positive_value: 'Vitamin E value must be greater than 0.',
          value_out_of_range: `Vitamin E must be between ${MIN_VITAMIN_E_MG_L}–${MAX_VITAMIN_E_MG_L} mg/L (${MIN_VITAMIN_E_MG_DL}–${MAX_VITAMIN_E_MG_DL} mg/dL, ${MIN_VITAMIN_E_UMOL_L}–${MAX_VITAMIN_E_UMOL_L} µmol/L).`,
        } as Record<VitaminEErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の診断に代わるものではありません・基準範囲は検査機関により異なります',
        disclaimerBody:
          '血清ビタミン E（α-トコフェロール）の基準範囲は検査機関・年齢により異なります（成人の一般的な目安は約 5–20 mg/L、0.5–2.0 mg/dL）。血中ビタミン E は血清脂質と連動して変動するため、総脂質との比（ビタミン E / 総脂質比）とあわせて解釈されるのが一般的です。高用量補充には出血リスクがあるため必ず医師にご相談ください。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          marked_low_2_2mg: '2.2 mg/L（著明低値例）',
          low_4_2mg: '4.2 mg/L（やや低値）',
          normal_12mg: '12 mg/L（一般的範囲）',
          normal_1_5mgdl: '1.5 mg/dL（一般的範囲）',
          high_80umol: '80 µmol/L（高値・出血注意）',
        } as Record<VitaminEPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle:
          'ビタミン E（α-トコフェロール）単位換算（mg/L ↔ mg/dL ↔ µmol/L）',
        unitLabel: '血清ビタミン E 入力単位',
        inputLabel: '血清ビタミン E 実測値',
        inputHint:
          unit === 'mg_l'
            ? `有効範囲: ${MIN_VITAMIN_E_MG_L}–${MAX_VITAMIN_E_MG_L} mg/L · 1 mg/L ≈ ${VITAMIN_E_UMOL_PER_MG_L} µmol/L`
            : unit === 'mg_dl'
              ? `有効範囲: ${MIN_VITAMIN_E_MG_DL}–${MAX_VITAMIN_E_MG_DL} mg/dL · 1 mg/dL = ${VITAMIN_E_MG_L_PER_MG_DL} mg/L ≈ ${VITAMIN_E_UMOL_PER_MG_DL} µmol/L`
              : `有効範囲: ${MIN_VITAMIN_E_UMOL_L}–${MAX_VITAMIN_E_UMOL_L} µmol/L · 1 µmol/L ≈ ${VITAMIN_E_MG_L_PER_UMOL.toFixed(4)} mg/L`,
        resultsTitle: '換算結果と参考区分',
        factorLabels: {
          mg_l: `1 mg/dL = 10 mg/L`,
          mg_dl: `mg/L × 0.1`,
          umol_l: `mg/L × ${VITAMIN_E_UMOL_PER_MG_L}`,
        },
        spectrumTitle: '参考スケール (mg/L・区間分割)',
        lowAlertTitle:
          data?.band === 'marked_low'
            ? '著明低値域（< 3.0 mg/L）'
            : '低値傾向（3.0 – < 5.0 mg/L）',
        lowAlertBody:
          '血清 α-トコフェロールの低値は、脂肪吸収不良、胆汁うっ滞性肝疾患、摂取不足、または低脂血症に伴うことがあります。補充の要否は総脂質（ビタミン E / 総脂質比）を含め医師が判断します。',
        mildHighAlertTitle: '軽度高値域（> 20.0 – 30.0 mg/L）',
        mildHighAlertBody:
          '20 mg/L を超える値は高脂血症（コレステロール・中性脂肪高値）やサプリメント摂取でみられることがあります。血中脂質と摂取歴をあわせて確認してください。',
        markedHighAlertTitle: '高値域（> 30.0 mg/L）・出血リスク注意',
        markedHighAlertBody:
          'ビタミン E の高用量補充は出血リスク（特にワルファリン等の抗凝固薬やアスピリン等の抗血小板薬併用時）を高めるおそれがあります。自己判断での高用量摂取は避け、必ず医師にご相談ください。',
        lipidAndSafetyTitle: '血中脂質による変動と高用量補充の出血リスク注意',
        lipidAndSafetyBody:
          'ビタミン E はリポ蛋白に結合して運ばれるため血清脂質と連動して変動し、ビタミン E / 総脂質比での評価が重視されます。また高用量補充には出血リスクがあり医師の指示が必要です。基準範囲は検査機関により異なります。',
        bands: {
          marked_low: '著明低値域（< 3.0 mg/L）',
          low: 'やや低値域（3.0 – < 5.0 mg/L）',
          normal: '一般的参考範囲（5.0 – 20.0 mg/L）',
          mild_high: '軽度高値域（> 20.0 – 30.0 mg/L）',
          marked_high: '著明高値域（> 30.0 mg/L）',
        } as Record<VitaminEBand, string>,
        refSectionTitle: '血清ビタミン E の一般的な参考区分と対照表',
        refSectionSubtitle:
          '成人血清 α-トコフェロールの一般的な参考範囲は約 5–20 mg/L（0.5–2.0 mg/dL、約 11.61–46.44 µmol/L）とされますが（小児はやや低め）、検査機関や測定法により異なります。検査報告書の基準値をご参照ください。',
        tableTitle: '血清ビタミン E（α-トコフェロール）参考区分対照表',
        colCategory: '参考区分',
        colMgL: 'mg/L',
        colMgDl: 'mg/dL',
        colUmolL: 'µmol/L',
        colNote: '補足説明（参考用）',
        rowLabels: {
          marked_low: '著明低値',
          low: 'やや低値',
          normal: '一般的範囲',
          mild_high: '軽度高値',
          marked_high: '著明高値',
        } as Record<VitaminEBand, string>,
        rowNotes: {
          marked_low:
            '約 3.0 mg/L（約 6.97 µmol/L）未満。欠乏、脂肪吸収障害、低脂血症などの可能性があり医師による評価が必要です。',
          low: '3.0 – < 5.0 mg/L（0.30 – < 0.50 mg/dL）。成人では境界〜やや低値（小児や低脂質状態では低めに出ることがあります）。総脂質比とあわせて評価します。',
          normal:
            '成人の一般的な参考範囲（約 5–20 mg/L、0.5–2.0 mg/dL）。検査機関により上限・下限が異なり、高脂血症時はみかけ上高く出ることがあります。',
          mild_high:
            '> 20.0 – 30.0 mg/L（> 2.00 – 3.00 mg/dL）。高脂血症やサプリメント摂取でみられることがあり、脂質プロファイルと摂取状況の確認が必要です。',
          marked_high:
            '> 30.0 mg/L（> 3.00 mg/dL）。高用量補充に伴う上昇が多く、出血リスクに注意が必要です。自己判断での過剰摂取を避け医師に相談してください。',
        } as Record<VitaminEBand, string>,
        formulaSectionTitle: '換算係数口径と臨床上の注意点',
        caveats: [
          {
            title: '標準的な臨床換算係数口径（2.322）',
            desc: `α-トコフェロール分子量（約 ${VITAMIN_E_MOLECULAR_WEIGHT} g/mol）に基づき、1 mg/L ≈ ${VITAMIN_E_UMOL_PER_MG_L} µmol/L（厳密比 1000/${VITAMIN_E_MOLECULAR_WEIGHT} ≈ 2.3217）、1 mg/dL = 10 mg/L ≈ ${VITAMIN_E_UMOL_PER_MG_DL} µmol/L、逆換算 1 µmol/L ≈ ${VITAMIN_E_MG_L_PER_UMOL.toFixed(4)} mg/L を採用しています。`,
          },
          {
            title: '血中脂質との連動（ビタミン E / 総脂質比）',
            desc: 'ビタミン E は血中リポ蛋白と結合して輸送されるため、総コレステロール・中性脂肪の増減で血清値も上下します。総脂質との比（ビタミン E / 総脂質比）での併用解釈が推奨されます。',
          },
          {
            title: '高用量補充の出血リスク・医師指導必須',
            desc: '高用量のビタミン E 補充は出血リスクを高め、特に抗凝固薬（ワルファリン等）や抗血小板薬（アスピリン等）服用中の方は注意が必要です。補充は必ず医師の指導に従ってください。',
          },
          {
            title: '基準範囲は検査機関により異なる・医師判断の代替不可',
            desc: '基準範囲（目安約 5–20 mg/L）は検査機関や年齢により異なります。本ツールの結果は参考情報であり、医師の診断・治療判断に代わるものではありません。',
          },
        ],
        reportTitle:
          'DevToolBox 血清ビタミン E（α-トコフェロール）単位換算レポート',
        reportResultPrefix: '換算結果（血清ビタミン E / α-トコフェロール）',
        reportBandPrefix: '参考区分',
        reportBasisLine: `換算係数口径: α-トコフェロール分子量 ≈ ${VITAMIN_E_MOLECULAR_WEIGHT} g/mol · 1 mg/L ≈ ${VITAMIN_E_UMOL_PER_MG_L} µmol/L · 1 mg/dL = 10 mg/L ≈ ${VITAMIN_E_UMOL_PER_MG_DL} µmol/L`,
        reportDisclaimer:
          '免責事項: 血清ビタミン E は血中脂質により変動するためビタミン E / 総脂質比とあわせて解釈され、高用量補充には出血リスクがあり医師の指導が必要です。基準範囲は検査機関により異なり、医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応のビタミン E 単位です。',
          empty_value: '血清ビタミン E の値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_VITAMIN_E_MG_L}–${MAX_VITAMIN_E_MG_L} mg/L（${MIN_VITAMIN_E_MG_DL}–${MAX_VITAMIN_E_MG_DL} mg/dL、${MIN_VITAMIN_E_UMOL_L}–${MAX_VITAMIN_E_UMOL_L} µmol/L）です。`,
        } as Record<VitaminEErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 参考区间因实验室而异',
      disclaimerBody:
        '血清维生素 E（α-生育酚）参考区间因医院实验室与年龄段而异（成人常见约 5–20 mg/L，即 0.5–2.0 mg/dL）。维生素 E 随血脂水平波动，临床解读常需结合血脂（如维生素 E / 总脂质比）；大剂量补充存在出血风险，切勿自行盲目大剂量服用，须遵医嘱。本结果仅供参考，不能替代医生判断。',
      presetsLabel: '快捷预设',
      presetNames: {
        marked_low_2_2mg: '2.2 mg/L（显著偏低）',
        low_4_2mg: '4.2 mg/L（偏低参考）',
        normal_12mg: '12 mg/L（常见正常）',
        normal_1_5mgdl: '1.5 mg/dL（常见正常）',
        high_80umol: '80 µmol/L（明显升高）',
      } as Record<VitaminEPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle:
        '维生素 E（α-生育酚）三单位双向换算（mg/L ↔ mg/dL ↔ µmol/L）',
      unitLabel: '血清维生素 E 输入单位',
      inputLabel: '血清维生素 E 实测值',
      inputHint:
        unit === 'mg_l'
          ? `有效范围：${MIN_VITAMIN_E_MG_L}–${MAX_VITAMIN_E_MG_L} mg/L · 1 mg/L ≈ ${VITAMIN_E_UMOL_PER_MG_L} µmol/L`
          : unit === 'mg_dl'
            ? `有效范围：${MIN_VITAMIN_E_MG_DL}–${MAX_VITAMIN_E_MG_DL} mg/dL · 1 mg/dL = ${VITAMIN_E_MG_L_PER_MG_DL} mg/L ≈ ${VITAMIN_E_UMOL_PER_MG_DL} µmol/L`
            : `有效范围：${MIN_VITAMIN_E_UMOL_L}–${MAX_VITAMIN_E_UMOL_L} µmol/L · 1 µmol/L ≈ ${VITAMIN_E_MG_L_PER_UMOL.toFixed(4)} mg/L`,
      resultsTitle: '换算结果与参考分级定位',
      factorLabels: {
        mg_l: `1 mg/dL = 10 mg/L`,
        mg_dl: `mg/L × 0.1`,
        umol_l: `mg/L × ${VITAMIN_E_UMOL_PER_MG_L}`,
      },
      spectrumTitle: '参考刻度 (mg/L·分段刻度)',
      lowAlertTitle:
        data?.band === 'marked_low'
          ? '显著偏低区间（< 3.0 mg/L）'
          : '偏低参考区间（3.0 – < 5.0 mg/L）',
      lowAlertBody:
        '血清 α-生育酚偏低可能与脂肪吸收不良、胆汁淤积性肝病、膳食摄入不足或低血脂状态有关。临床解读须结合血脂（维生素 E / 总脂质比）由医生综合评估，切勿自行盲目补充。',
      mildHighAlertTitle: '轻度偏高区间（> 20.0 – 30.0 mg/L）',
      mildHighAlertBody:
        '高于 20 mg/L 常见于高脂血症（胆固醇或甘油三酯升高）伴随的同步升高，或日常补充剂摄入。建议结合空腹血脂谱与补充剂使用情况解读。',
      markedHighAlertTitle: '明显升高区间（> 30.0 mg/L）· 出血风险警示',
      markedHighAlertBody:
        '大剂量补充维生素 E 存在出血风险（合用华法林等抗凝药或阿司匹林等抗血小板药物时风险更高），并可能干扰维生素 K 凝血功能。切勿自行大剂量补充，务必遵医嘱评估调整。',
      lipidAndSafetyTitle: '血脂波动影响 · 大剂量补充出血风险须遵医嘱',
      lipidAndSafetyBody:
        '维生素 E 在血液中主要随脂蛋白转运，数值会随血脂水平明显波动，解读常需结合血脂（如维生素 E / 总脂质比）；大剂量补充有出血风险须遵医嘱。各实验室参考区间不同，仅供参考，不能替代医生判断。',
      bands: {
        marked_low: '显著偏低区间（< 3.0 mg/L）',
        low: '偏低参考区间（3.0 – < 5.0 mg/L）',
        normal: '常见参考范围（5.0 – 20.0 mg/L）',
        mild_high: '轻度偏高区间（> 20.0 – 30.0 mg/L）',
        marked_high: '明显升高区间（> 30.0 mg/L）',
      } as Record<VitaminEBand, string>,
      refSectionTitle: '血清维生素 E（α-生育酚）常见参考分级与对照表',
      refSectionSubtitle:
        '成人血清 α-生育酚常见参考区间约为 5–20 mg/L（0.5–2.0 mg/dL，约 11.61–46.44 µmol/L），婴幼儿及儿童参考下限可能略低；不同实验室与检测方法存在差异，请以化验单所附参考区间为准。',
      tableTitle: '血清维生素 E（α-生育酚）常见参考分级对照表',
      colCategory: '参考分级',
      colMgL: 'mg/L',
      colMgDl: 'mg/dL',
      colUmolL: 'µmol/L',
      colNote: '临床提示（仅供参考）',
      rowLabels: {
        marked_low: '显著偏低',
        low: '偏低区间',
        normal: '常见参考',
        mild_high: '轻度偏高',
        marked_high: '明显升高',
      } as Record<VitaminEBand, string>,
      rowNotes: {
        marked_low:
          '约 < 3.0 mg/L（< 6.97 µmol/L），提示维生素 E 缺乏风险、脂肪吸收不良或低脂蛋白血症等可能，须由医生结合血脂比值等进一步排查。',
        low: '3.0 – < 5.0 mg/L（0.30 – < 0.50 mg/dL），成人多属临界偏低（部分儿童或低血脂人群可偏低），解读常需结合维生素 E / 总脂质比。',
        normal:
          '成人常见参考范围约 5–20 mg/L（0.5–2.0 mg/dL）；各实验室上下限略有差异，且高血脂时血清浓度可升高从而掩盖潜在不足。',
        mild_high:
          '> 20.0 – 30.0 mg/L（> 2.00 – 3.00 mg/dL），常见于高脂血症或服用补充剂人群，建议结合血脂水平与用药史由医生评估。',
        marked_high:
          '> 30.0 mg/L（> 3.00 mg/dL），多与大剂量补充维生素 E 有关。大剂量补充有出血风险，切勿自行服用，须遵医嘱处理。',
      } as Record<VitaminEBand, string>,
      formulaSectionTitle: '换算系数口径与临床注意事项',
      caveats: [
        {
          title: '换算系数口径（1 mg/L ≈ 2.322 µmol/L）',
          desc: `按 α-生育酚分子量约 ${VITAMIN_E_MOLECULAR_WEIGHT} g/mol 取临床常用换算系数：1 mg/L ≈ ${VITAMIN_E_UMOL_PER_MG_L} µmol/L（理论比值 1000/${VITAMIN_E_MOLECULAR_WEIGHT} ≈ 2.3217），1 mg/dL = 10 mg/L ≈ ${VITAMIN_E_UMOL_PER_MG_DL} µmol/L；反向 1 µmol/L ≈ ${VITAMIN_E_MG_L_PER_UMOL.toFixed(4)} mg/L。`,
        },
        {
          title: '随血脂波动 · 常需结合维生素 E / 总脂质比',
          desc: '维生素 E 属于脂溶性维生素，在血清中主要依托脂蛋白转运。高脂血症可使单次血清测定值偏高，低脂血症则偏低，临床常结合胆固醇、甘油三酯计算维生素 E / 总脂质比进行判断。',
        },
        {
          title: '大剂量补充有出血风险 · 必须遵医嘱',
          desc: '长期或大剂量补充维生素 E 可能拮抗维生素 K 并增加出血倾向，尤其正在服用华法林、阿司匹林等抗凝/抗血小板药物者风险更高，任何补充方案均须遵医嘱。',
        },
        {
          title: '参考区间因实验室而异 · 仅供参考不能替代医生判断',
          desc: '不同医疗机构检测平台与参考人群的参考范围（成人常见约 5–20 mg/L）不尽相同。本工具仅作单位换算与科普参考，不能替代医生诊断与治疗决策。',
        },
      ],
      reportTitle: 'DevToolBox 血清维生素 E（α-生育酚）单位换算报告',
      reportResultPrefix: '血清维生素 E（α-生育酚）换算结果',
      reportBandPrefix: '参考分级定位',
      reportBasisLine: `换算系数口径：α-生育酚分子量 ≈ ${VITAMIN_E_MOLECULAR_WEIGHT} g/mol · 1 mg/L ≈ ${VITAMIN_E_UMOL_PER_MG_L} µmol/L · 1 mg/dL = 10 mg/L ≈ ${VITAMIN_E_UMOL_PER_MG_DL} µmol/L`,
      reportDisclaimer:
        '免责声明：维生素 E 随血脂水平波动，解读常需结合血脂（如维生素 E / 总脂质比）；大剂量补充有出血风险须遵医嘱。参考区间因实验室而异，仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的维生素 E 单位。',
        empty_value: '请输入血清维生素 E 数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '血清维生素 E 数值必须大于 0。',
        value_out_of_range: `请输入有效范围：${MIN_VITAMIN_E_MG_L}–${MAX_VITAMIN_E_MG_L} mg/L（${MIN_VITAMIN_E_MG_DL}–${MAX_VITAMIN_E_MG_DL} mg/dL，${MIN_VITAMIN_E_UMOL_L}–${MAX_VITAMIN_E_UMOL_L} µmol/L）。`,
      } as Record<VitaminEErrorCode, string>,
    }
  }, [language, unit, data?.band])

  const handleUnitSwitch = (nextUnit: VitaminEUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertVitaminE(parsed, unit, nextUnit)
      setValue(formatInputForUnit(converted, nextUnit))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: VitaminEPreset) => {
    setUnit(preset.unit)
    setValue(preset.value)
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
  }

  const gaugePct = useMemo(() => {
    if (!data) return 0
    return computeGaugePct(data.rawMgL)
  }, [data])

  const reportText = useMemo(() => {
    if (!data) return ''
    return [
      ui.reportTitle,
      '------------------------------',
      `${ui.reportResultPrefix}:`,
      `  mg/L:   ${data.mgL.toFixed(2)} mg/L`,
      `  mg/dL:  ${data.mgDl.toFixed(3)} mg/dL`,
      `  µmol/L: ${data.umolL.toFixed(3)} µmol/L`,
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
                {VITAMIN_E_UNIT_OPTIONS.map(opt => (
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
                htmlFor="vitamin-e-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="vitamin-e-value-input"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {VITAMIN_E_UNIT_OPTIONS.find(u => u.id === unit)?.label}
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
                      unit === 'mg_l'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      mg/L
                    </div>
                    <div className="mt-1 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.mgL.toFixed(2)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.mg_l}
                    </div>
                  </div>

                  <div
                    className={`rounded-xl border p-3.5 ${
                      unit === 'mg_dl'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      mg/dL
                    </div>
                    <div className="mt-1 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.mgDl.toFixed(3)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.mg_dl}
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
                      {data.umolL.toFixed(3)}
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
                      {data.mgL.toFixed(2)} mg/L ({data.mgDl.toFixed(3)} mg/dL ·{' '}
                      {data.umolL.toFixed(3)} µmol/L)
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
                {data.isDeficiencyRisk && (
                  <div
                    className={`flex items-start gap-2.5 rounded-lg border p-3 text-xs ${
                      data.band === 'marked_low'
                        ? 'border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/35 text-rose-800 dark:text-rose-200'
                        : 'border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35 text-amber-800 dark:text-amber-200'
                    }`}
                  >
                    <AlertTriangle
                      className={`w-4 h-4 flex-shrink-0 mt-0.5 ${
                        data.band === 'marked_low'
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

                {data.band === 'mild_high' && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35 p-3 text-xs text-amber-800 dark:text-amber-200">
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <div className="font-semibold">
                        {ui.mildHighAlertTitle}
                      </div>
                      <p className="leading-relaxed">{ui.mildHighAlertBody}</p>
                    </div>
                  </div>
                )}

                {data.isBleedingRiskRange && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/35 p-3 text-xs text-rose-800 dark:text-rose-200">
                    <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <div className="font-semibold">
                        {ui.markedHighAlertTitle}
                      </div>
                      <p className="leading-relaxed">
                        {ui.markedHighAlertBody}
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/25 p-3 text-xs text-amber-800 dark:text-amber-200">
                  <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <div className="font-semibold">
                      {ui.lipidAndSafetyTitle}
                    </div>
                    <p className="leading-relaxed">{ui.lipidAndSafetyBody}</p>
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
                    <th className="py-2 pr-3 font-medium">{ui.colMgL}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colMgDl}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colUmolL}</th>
                    <th className="py-2 font-medium">{ui.colNote}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                  {VITAMIN_E_REFERENCE_RANGES.map(row => {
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
                          {row.mgLRange}
                        </td>
                        <td className="py-2.5 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                          {row.mgDlRange}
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
