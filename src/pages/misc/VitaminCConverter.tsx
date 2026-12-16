import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  MAX_VITAMIN_C_MG_DL,
  MAX_VITAMIN_C_MG_L,
  MAX_VITAMIN_C_UMOL_L,
  MIN_VITAMIN_C_MG_DL,
  MIN_VITAMIN_C_MG_L,
  MIN_VITAMIN_C_UMOL_L,
  VITAMIN_C_DEFICIENT_MAX_MG_L,
  VITAMIN_C_LOW_MAX_MG_L,
  VITAMIN_C_MG_L_PER_MG_DL,
  VITAMIN_C_MG_L_PER_UMOL,
  VITAMIN_C_MOLECULAR_WEIGHT,
  VITAMIN_C_REFERENCE_RANGES,
  VITAMIN_C_SUFFICIENT_MAX_MG_L,
  VITAMIN_C_UMOL_PER_MG_DL,
  VITAMIN_C_UMOL_PER_MG_L,
  convertVitaminC,
  parseAndCalculateVitaminC,
  type VitaminCBand,
  type VitaminCErrorCode,
  type VitaminCUnit,
} from '../../lib/vitaminCConverter'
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

interface VitaminCPreset {
  id:
    | 'deficient_1_2mg'
    | 'low_3mg'
    | 'sufficient_10mg'
    | 'sufficient_1_2mgdl'
    | 'elevated_140umol'
  unit: VitaminCUnit
  value: string
}

const PRESETS: readonly VitaminCPreset[] = [
  { id: 'deficient_1_2mg', unit: 'mg_l', value: '1.2' },
  { id: 'low_3mg', unit: 'mg_l', value: '3' },
  { id: 'sufficient_10mg', unit: 'mg_l', value: '10' },
  { id: 'sufficient_1_2mgdl', unit: 'mg_dl', value: '1.2' },
  { id: 'elevated_140umol', unit: 'umol_l', value: '140' },
] as const

const DEFAULT_PRESET = PRESETS[2]

const BAND_BADGE_COLORS: Record<VitaminCBand, string> = {
  deficient:
    'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900/40 dark:text-rose-300 dark:border-rose-800',
  low: 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800',
  sufficient:
    'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800',
  elevated:
    'bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-900/40 dark:text-sky-300 dark:border-sky-800',
}

interface SpectrumSegment {
  band: VitaminCBand
  min: number
  max: number
  startPct: number
  widthPct: number
  color: string
  title: string
}

const SPECTRUM_MAX_DISPLAY_MG_L = 30

const SPECTRUM_SEGMENTS: readonly SpectrumSegment[] = [
  {
    band: 'deficient',
    min: MIN_VITAMIN_C_MG_L,
    max: VITAMIN_C_DEFICIENT_MAX_MG_L,
    startPct: 0,
    widthPct: 18,
    color: 'bg-rose-500',
    title: '< 2.0 mg/L',
  },
  {
    band: 'low',
    min: VITAMIN_C_DEFICIENT_MAX_MG_L,
    max: VITAMIN_C_LOW_MAX_MG_L,
    startPct: 18,
    widthPct: 18,
    color: 'bg-amber-400',
    title: '2.0 – 4.0 mg/L',
  },
  {
    band: 'sufficient',
    min: VITAMIN_C_LOW_MAX_MG_L,
    max: VITAMIN_C_SUFFICIENT_MAX_MG_L,
    startPct: 36,
    widthPct: 44,
    color: 'bg-emerald-500',
    title: '> 4.0 – 20.0 mg/L',
  },
  {
    band: 'elevated',
    min: VITAMIN_C_SUFFICIENT_MAX_MG_L,
    max: SPECTRUM_MAX_DISPLAY_MG_L,
    startPct: 80,
    widthPct: 20,
    color: 'bg-sky-500',
    title: '> 20.0 mg/L',
  },
] as const

const SPECTRUM_TICKS: readonly { pct: number; label: string }[] = [
  { pct: 0, label: '0.05' },
  { pct: 18, label: '2' },
  { pct: 36, label: '4' },
  { pct: 80, label: '20' },
  { pct: 100, label: '30+' },
]

function computeGaugePct(mgL: number): number {
  for (const seg of SPECTRUM_SEGMENTS) {
    if (mgL <= seg.max + 1e-9 || seg.band === 'elevated') {
      const span = seg.max - seg.min
      const ratio =
        span > 0 ? Math.max(0, Math.min(1, (mgL - seg.min) / span)) : 0
      const pct = seg.startPct + ratio * seg.widthPct
      return Math.max(1, Math.min(99, pct))
    }
  }
  return 99
}

const VITAMIN_C_UNIT_OPTIONS: readonly {
  id: VitaminCUnit
  label: string
}[] = [
  { id: 'mg_l', label: 'mg/L' },
  { id: 'mg_dl', label: 'mg/dL' },
  { id: 'umol_l', label: 'µmol/L' },
]

function formatInputForUnit(val: number, unit: VitaminCUnit): string {
  if (unit === 'mg_l') return Number(val.toFixed(2)).toString()
  if (unit === 'mg_dl') return Number(val.toFixed(3)).toString()
  return Number(val.toFixed(3)).toString()
}

export default function VitaminCConverter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<VitaminCUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculateVitaminC({ value, unit }),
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
          'Plasma Vitamin C (ascorbic acid) reference ranges vary across laboratories and assays (commonly < 2 mg/L suggests deficiency, 2–4 mg/L is low/marginal, and > 4 mg/L—often ~4–20 mg/L—is typically sufficient). Plasma levels are strongly affected by recent dietary/supplement intake, smoking, inflammation, and specimen handling (rapid oxidation), so a single test cannot diagnose deficiency or excess alone. Always consult a physician before supplementing.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          deficient_1_2mg: '1.2 mg/L (Deficiency Risk)',
          low_3mg: '3 mg/L (Low / Marginal)',
          sufficient_10mg: '10 mg/L (Sufficient)',
          sufficient_1_2mgdl: '1.2 mg/dL (Sufficient)',
          elevated_140umol: '140 µmol/L (Elevated)',
        } as Record<VitaminCPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle:
          'Plasma Vitamin C (Ascorbic Acid) Converter (mg/L ↔ mg/dL ↔ µmol/L)',
        unitLabel: 'Plasma Vitamin C Input Unit',
        inputLabel: 'Plasma Vitamin C Value',
        inputHint:
          unit === 'mg_l'
            ? `Valid range: ${MIN_VITAMIN_C_MG_L}–${MAX_VITAMIN_C_MG_L} mg/L · 1 mg/L ≈ ${VITAMIN_C_UMOL_PER_MG_L} µmol/L`
            : unit === 'mg_dl'
              ? `Valid range: ${MIN_VITAMIN_C_MG_DL}–${MAX_VITAMIN_C_MG_DL} mg/dL · 1 mg/dL = ${VITAMIN_C_MG_L_PER_MG_DL} mg/L ≈ ${VITAMIN_C_UMOL_PER_MG_DL} µmol/L`
              : `Valid range: ${MIN_VITAMIN_C_UMOL_L}–${MAX_VITAMIN_C_UMOL_L} µmol/L · 1 µmol/L ≈ ${VITAMIN_C_MG_L_PER_UMOL.toFixed(4)} mg/L`,
        resultsTitle: 'Converted Values & Reference Tier',
        factorLabels: {
          mg_l: '1 mg/dL = 10 mg/L',
          mg_dl: 'mg/L × 0.1',
          umol_l: `mg/L × ${VITAMIN_C_UMOL_PER_MG_L}`,
        },
        spectrumTitle: 'Reference Scale (mg/L, piecewise)',
        lowAlertTitle:
          data?.band === 'deficient'
            ? 'Deficiency-Suggestive Range (< 2.0 mg/L)'
            : 'Low / Marginal Range (2.0 – 4.0 mg/L)',
        lowAlertBody:
          data?.band === 'deficient'
            ? 'Levels below 2.0 mg/L (~11.36 µmol/L) are commonly associated with Vitamin C depletion or scurvy risk, but can also result from acute inflammation, smoking, or delayed specimen processing (ascorbic acid oxidizes rapidly). A physician must evaluate symptoms, diet, and sample quality before diagnosing deficiency.'
            : 'Levels between 2.0 and 4.0 mg/L (0.20–0.40 mg/dL) suggest suboptimal/marginal Vitamin C status. Recent low intake, smoking, or specimen oxidation can lower results; discuss dietary intake and supplementation with a physician.',
        elevatedAlertTitle: 'Elevated Plasma Level (> 20.0 mg/L)',
        elevatedAlertBody:
          'Values above 20.0 mg/L (> 2.00 mg/dL) commonly reflect recent high-dose oral supplements or intravenous ascorbic acid. While excess is largely excreted in urine, high doses can cause GI upset and increase oxalate kidney stone risk in susceptible individuals—supplement only under medical guidance.',
        stabilityAndSafetyTitle:
          'Pre-Analytical Oxidation, Confounders & Medical Guidance',
        stabilityAndSafetyBody:
          'Plasma ascorbic acid is highly sensitive to recent vitamin C intake, smoking, systemic inflammation, and specimen handling (light, warmth, or delayed separation causes rapid oxidation and falsely low values). A single value cannot confirm deficiency or excess; reference intervals vary by laboratory and supplementation must follow medical advice.',
        bands: {
          deficient: 'Deficiency Risk (< 2.0 mg/L)',
          low: 'Low / Marginal (2.0 – 4.0 mg/L)',
          sufficient: 'Typically Sufficient (> 4.0 – 20.0 mg/L)',
          elevated: 'Elevated / Supplemented (> 20.0 mg/L)',
        } as Record<VitaminCBand, string>,
        refSectionTitle: 'Common Plasma Vitamin C Reference Tiers',
        refSectionSubtitle:
          'Common reference tiers treat < 2.0 mg/L (< 11.36 µmol/L) as suggesting deficiency, 2.0–4.0 mg/L as low/marginal, and > 4.0 mg/L (commonly ~4–20 mg/L or 0.4–2.0 mg/dL) as typically sufficient. Exact cutoffs vary by laboratory and assay—always refer to your lab report.',
        tableTitle: 'Plasma Vitamin C (Ascorbic Acid) Reference Tier Table',
        colCategory: 'Tier / Category',
        colMgL: 'mg/L',
        colMgDl: 'mg/dL',
        colUmolL: 'µmol/L',
        colNote: 'Clinical Context (Reference Only)',
        rowLabels: {
          deficient: 'Deficiency Risk',
          low: 'Low / Marginal',
          sufficient: 'Sufficient Range',
          elevated: 'Elevated',
        } as Record<VitaminCBand, string>,
        rowNotes: {
          deficient:
            '< 2.0 mg/L (< 0.20 mg/dL, < 11.36 µmol/L); suggests depletion/deficiency risk, though inflammation or sample oxidation can cause false lows. Requires clinical correlation.',
          low: '2.0 – 4.0 mg/L (0.20 – 0.40 mg/dL, 11.36 – 22.71 µmol/L); marginal/low status, often seen with low fruit/vegetable intake, smoking, or acute illness.',
          sufficient:
            '> 4.0 – 20.0 mg/L (> 0.40 – 2.00 mg/dL); generally considered adequate/sufficient in adults (lab upper limits vary). Reflects recent intake as well as tissue status.',
          elevated:
            '> 20.0 mg/L (> 2.00 mg/dL, > 113.56 µmol/L); usually seen after recent high-dose supplementation or IV administration. Avoid megadoses without medical supervision.',
        } as Record<VitaminCBand, string>,
        formulaSectionTitle: 'Conversion Basis & Clinical Caveats',
        caveats: [
          {
            title: 'Standard Clinical Conversion Factor (5.678)',
            desc: `Based on ascorbic acid molecular weight (~${VITAMIN_C_MOLECULAR_WEIGHT} g/mol): 1 mg/L ≈ ${VITAMIN_C_UMOL_PER_MG_L} µmol/L (exact ratio 1000/${VITAMIN_C_MOLECULAR_WEIGHT} ≈ 5.6779), 1 mg/dL = 10 mg/L ≈ ${VITAMIN_C_UMOL_PER_MG_DL} µmol/L, and inversely 1 µmol/L ≈ ${VITAMIN_C_MG_L_PER_UMOL.toFixed(4)} mg/L.`,
          },
          {
            title: 'Affected by Recent Intake, Smoking & Inflammation',
            desc: 'Plasma Vitamin C fluctuates quickly after meals or supplements, runs lower in smokers due to higher oxidative turnover, and drops transiently during acute or chronic inflammation.',
          },
          {
            title: 'Rapid Specimen Oxidation (Handling Sensitive)',
            desc: 'Ascorbic acid oxidizes rapidly at room temperature or under light. Blood samples generally require chilled handling, light protection, and timely stabilization/acidification; improper storage can falsely depress results.',
          },
          {
            title: 'Cannot Diagnose Alone · Follow Physician Guidance',
            desc: 'Reference ranges vary across laboratories. A single plasma value cannot confirm deficiency or excess, and supplementation (especially high-dose use in patients with kidney stone or iron-overload risk) must be guided by a physician.',
          },
        ],
        reportTitle:
          'DevToolBox Plasma Vitamin C (Ascorbic Acid) Conversion Report',
        reportResultPrefix: 'Converted Plasma Vitamin C (Ascorbic Acid)',
        reportBandPrefix: 'Reference Tier',
        reportBasisLine: `Conversion Basis: Ascorbic Acid MW ≈ ${VITAMIN_C_MOLECULAR_WEIGHT} g/mol · 1 mg/L ≈ ${VITAMIN_C_UMOL_PER_MG_L} µmol/L · 1 mg/dL = 10 mg/L ≈ ${VITAMIN_C_UMOL_PER_MG_DL} µmol/L`,
        reportDisclaimer:
          'Disclaimer: Plasma Vitamin C is strongly affected by recent intake, smoking, inflammation, and sample oxidation, and cannot diagnose deficiency or excess alone; supplementation requires medical advice. Reference ranges vary by lab; for reference only, cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported Vitamin C unit.',
          empty_value: 'Please enter a plasma Vitamin C value.',
          invalid_value: 'Please enter a valid numeric Vitamin C value.',
          non_positive_value: 'Vitamin C value must be greater than 0.',
          value_out_of_range: `Vitamin C must be between ${MIN_VITAMIN_C_MG_L}–${MAX_VITAMIN_C_MG_L} mg/L (${MIN_VITAMIN_C_MG_DL}–${MAX_VITAMIN_C_MG_DL} mg/dL, ${MIN_VITAMIN_C_UMOL_L}–${MAX_VITAMIN_C_UMOL_L} µmol/L).`,
        } as Record<VitaminCErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の診断に代わるものではありません・基準範囲は検査機関により異なります',
        disclaimerBody:
          '血漿ビタミン C（アスコルビン酸）の基準範囲は検査機関により異なります（一般的目安として < 2 mg/L で欠乏示唆、2–4 mg/L でやや低値、> 4 mg/L・多くは約 4–20 mg/L で概ね充足）。直近の食事・サプリ摂取、喫煙、炎症、および検体保存（酸化しやすさ）の影響を大きく受けるため、単独の数値で欠乏や過剰を確定診断することはできません。補充は必ず医師の指示に従ってください。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          deficient_1_2mg: '1.2 mg/L（欠乏示唆）',
          low_3mg: '3 mg/L（やや低値）',
          sufficient_10mg: '10 mg/L（概ね充足）',
          sufficient_1_2mgdl: '1.2 mg/dL（概ね充足）',
          elevated_140umol: '140 µmol/L（高値例）',
        } as Record<VitaminCPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle:
          '血漿ビタミン C（アスコルビン酸）単位換算（mg/L ↔ mg/dL ↔ µmol/L）',
        unitLabel: '血漿ビタミン C 入力単位',
        inputLabel: '血漿ビタミン C 実測値',
        inputHint:
          unit === 'mg_l'
            ? `有効範囲: ${MIN_VITAMIN_C_MG_L}–${MAX_VITAMIN_C_MG_L} mg/L · 1 mg/L ≈ ${VITAMIN_C_UMOL_PER_MG_L} µmol/L`
            : unit === 'mg_dl'
              ? `有効範囲: ${MIN_VITAMIN_C_MG_DL}–${MAX_VITAMIN_C_MG_DL} mg/dL · 1 mg/dL = ${VITAMIN_C_MG_L_PER_MG_DL} mg/L ≈ ${VITAMIN_C_UMOL_PER_MG_DL} µmol/L`
              : `有効範囲: ${MIN_VITAMIN_C_UMOL_L}–${MAX_VITAMIN_C_UMOL_L} µmol/L · 1 µmol/L ≈ ${VITAMIN_C_MG_L_PER_UMOL.toFixed(4)} mg/L`,
        resultsTitle: '換算結果と参考区分',
        factorLabels: {
          mg_l: '1 mg/dL = 10 mg/L',
          mg_dl: 'mg/L × 0.1',
          umol_l: `mg/L × ${VITAMIN_C_UMOL_PER_MG_L}`,
        },
        spectrumTitle: '参考スケール (mg/L・区間分割)',
        lowAlertTitle:
          data?.band === 'deficient'
            ? '欠乏示唆域（< 2.0 mg/L）'
            : 'やや低値・境界域（2.0 – 4.0 mg/L）',
        lowAlertBody:
          data?.band === 'deficient'
            ? '2.0 mg/L（約 11.36 µmol/L）未満はビタミン C 欠乏や壊血病リスクを示唆しますが、急性炎症、喫煙、あるいは採血後の酸化（保存不備）でも低値になります。症状や検体条件を含め医師による評価が必要です。'
            : '2.0–4.0 mg/L（0.20–0.40 mg/dL）はやや低値・境界域の目安です。直近の摂取不足や喫煙・酸化の影響も受けるため、食事内容や補充の要否は医師にご相談ください。',
        elevatedAlertTitle: '高値域（> 20.0 mg/L）・補充後などにみられる範囲',
        elevatedAlertBody:
          '20.0 mg/L（2.00 mg/dL）を超える値は高用量サプリメント摂取や静脈内投与後に多くみられます。水溶性で多くは尿中排泄されますが、大量摂取では消化器症状や素因のある方のシュウ酸結石リスク等に注意が必要であり、医師の指導下で行ってください。',
        stabilityAndSafetyTitle:
          '直近摂取・喫煙・炎症・検体酸化の影響と医師指導の必要性',
        stabilityAndSafetyBody:
          '血漿アスコルビン酸は直近の食事・サプリ、喫煙、炎症、さらに検体保存中の酸化（遮光・冷却・迅速処理不足による見かけ上の低下）の影響を大きく受けます。単独では欠乏・過剰の診断はできず、基準範囲は検査機関により異なります。補充は必ず医師にご相談ください。',
        bands: {
          deficient: '欠乏示唆域（< 2.0 mg/L）',
          low: 'やや低値域（2.0 – 4.0 mg/L）',
          sufficient: '概ね充足域（> 4.0 – 20.0 mg/L）',
          elevated: '高値域（> 20.0 mg/L）',
        } as Record<VitaminCBand, string>,
        refSectionTitle: '血漿ビタミン C の一般的な参考区分と対照表',
        refSectionSubtitle:
          '一般的な参考区分では < 2.0 mg/L（< 11.36 µmol/L）が欠乏示唆、2.0–4.0 mg/L がやや低値、> 4.0 mg/L（多くは約 4–20 mg/L、0.4–2.0 mg/dL）が概ね充足とされます。実際の基準範囲は検査機関により異なります。',
        tableTitle: '血漿ビタミン C（アスコルビン酸）参考区分対照表',
        colCategory: '参考区分',
        colMgL: 'mg/L',
        colMgDl: 'mg/dL',
        colUmolL: 'µmol/L',
        colNote: '補足説明（参考用）',
        rowLabels: {
          deficient: '欠乏示唆',
          low: 'やや低値',
          sufficient: '概ね充足',
          elevated: '高値域',
        } as Record<VitaminCBand, string>,
        rowNotes: {
          deficient:
            '< 2.0 mg/L（< 0.20 mg/dL、< 11.36 µmol/L）。欠乏・壊血病リスクを示唆しますが、炎症や検体酸化による偽低値もあり臨床評価が必須です。',
          low: '2.0 – 4.0 mg/L（0.20 – 0.40 mg/dL、11.36 – 22.71 µmol/L）。境界〜やや低値域で、摂取不足・喫煙・急性疾患等でみられます。',
          sufficient:
            '> 4.0 – 20.0 mg/L（> 0.40 – 2.00 mg/dL）。成人では概ね充足とされる一般的な範囲（上限は検査機関により異なります）。直近摂取の影響も受けます。',
          elevated:
            '> 20.0 mg/L（> 2.00 mg/dL、> 113.56 µmol/L）。高用量サプリ摂取や点滴後などでみられます。自己判断での過剰摂取は避け医師にご相談ください。',
        } as Record<VitaminCBand, string>,
        formulaSectionTitle: '換算係数口径と臨床上の注意点',
        caveats: [
          {
            title: '標準的な臨床換算係数口径（5.678）',
            desc: `アスコルビン酸分子量（約 ${VITAMIN_C_MOLECULAR_WEIGHT} g/mol）に基づき、1 mg/L ≈ ${VITAMIN_C_UMOL_PER_MG_L} µmol/L（厳密比 1000/${VITAMIN_C_MOLECULAR_WEIGHT} ≈ 5.6779）、1 mg/dL = 10 mg/L ≈ ${VITAMIN_C_UMOL_PER_MG_DL} µmol/L、逆換算 1 µmol/L ≈ ${VITAMIN_C_MG_L_PER_UMOL.toFixed(4)} mg/L を採用しています。`,
          },
          {
            title: '直近摂取・喫煙・炎症による大きな変動',
            desc: '血漿ビタミン C は食後やサプリ摂取後すぐに上昇しやすく、喫煙者では代謝消費増加により低めに出ます。また急性・慢性炎症（CRP 上昇時など）では一過性に低下することがあります。',
          },
          {
            title: '検体保存条件（酸化しやすさ）への高い依存性',
            desc: 'アスコルビン酸は非常に酸化しやすいため、採血後の遮光・冷却・除蛋白/安定化処理が遅れると実際の体内値より低く測定される場合があります。',
          },
          {
            title: '単独診断不可・補充は医師指導必須',
            desc: '基準範囲は検査機関により異なります。本ツールは参考用であり医師の判断に代わるものではありません。腎結石・鉄過剰症リスクのある方を含め、補充は必ず医師にご相談ください。',
          },
        ],
        reportTitle:
          'DevToolBox 血漿ビタミン C（アスコルビン酸）単位換算レポート',
        reportResultPrefix: '換算結果（血漿ビタミン C / アスコルビン酸）',
        reportBandPrefix: '参考区分',
        reportBasisLine: `換算係数口径: アスコルビン酸分子量 ≈ ${VITAMIN_C_MOLECULAR_WEIGHT} g/mol · 1 mg/L ≈ ${VITAMIN_C_UMOL_PER_MG_L} µmol/L · 1 mg/dL = 10 mg/L ≈ ${VITAMIN_C_UMOL_PER_MG_DL} µmol/L`,
        reportDisclaimer:
          '免責事項: 血漿ビタミン C は直近摂取・喫煙・炎症・検体酸化の影響を大きく受けるため単独で欠乏や過剰を確定できず、補充は医師の指導が必要です。基準範囲は検査機関により異なり、医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応のビタミン C 単位です。',
          empty_value: '血漿ビタミン C の値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_VITAMIN_C_MG_L}–${MAX_VITAMIN_C_MG_L} mg/L（${MIN_VITAMIN_C_MG_DL}–${MAX_VITAMIN_C_MG_DL} mg/dL、${MIN_VITAMIN_C_UMOL_L}–${MAX_VITAMIN_C_UMOL_L} µmol/L）です。`,
        } as Record<VitaminCErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 参考区间因实验室而异',
      disclaimerBody:
        '血浆维生素 C（抗坏血酸）参考区间因实验室与检测方法而异（常见参考：< 2 mg/L 提示缺乏、2–4 mg/L 偏低、> 4 mg/L 多属充足，成人常见区间约 4–20 mg/L）。血浆维生素 C 受近期膳食/补充剂摄入、吸烟、急慢性炎症与样本保存（抗坏血酸极易氧化）影响大，不能单独据此确诊缺乏或过量；补充须遵医嘱。本结果仅供参考，不能替代医生判断。',
      presetsLabel: '快捷预设',
      presetNames: {
        deficient_1_2mg: '1.2 mg/L（提示缺乏）',
        low_3mg: '3 mg/L（偏低参考）',
        sufficient_10mg: '10 mg/L（多属充足）',
        sufficient_1_2mgdl: '1.2 mg/dL（多属充足）',
        elevated_140umol: '140 µmol/L（明显偏高）',
      } as Record<VitaminCPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle:
        '血浆维生素 C（抗坏血酸）三单位双向换算（mg/L ↔ mg/dL ↔ µmol/L）',
      unitLabel: '血浆维生素 C 输入单位',
      inputLabel: '血浆维生素 C 实测值',
      inputHint:
        unit === 'mg_l'
          ? `有效范围：${MIN_VITAMIN_C_MG_L}–${MAX_VITAMIN_C_MG_L} mg/L · 1 mg/L ≈ ${VITAMIN_C_UMOL_PER_MG_L} µmol/L`
          : unit === 'mg_dl'
            ? `有效范围：${MIN_VITAMIN_C_MG_DL}–${MAX_VITAMIN_C_MG_DL} mg/dL · 1 mg/dL = ${VITAMIN_C_MG_L_PER_MG_DL} mg/L ≈ ${VITAMIN_C_UMOL_PER_MG_DL} µmol/L`
            : `有效范围：${MIN_VITAMIN_C_UMOL_L}–${MAX_VITAMIN_C_UMOL_L} µmol/L · 1 µmol/L ≈ ${VITAMIN_C_MG_L_PER_UMOL.toFixed(4)} mg/L`,
      resultsTitle: '换算结果与参考分级定位',
      factorLabels: {
        mg_l: '1 mg/dL = 10 mg/L',
        mg_dl: 'mg/L × 0.1',
        umol_l: `mg/L × ${VITAMIN_C_UMOL_PER_MG_L}`,
      },
      spectrumTitle: '参考刻度 (mg/L·分段刻度)',
      lowAlertTitle:
        data?.band === 'deficient'
          ? '缺乏提示区间（< 2.0 mg/L）'
          : '偏低参考区间（2.0 – 4.0 mg/L）',
      lowAlertBody:
        data?.band === 'deficient'
          ? '低于 2.0 mg/L（约 11.36 µmol/L）常见于维生素 C 缺乏或坏血病风险，但急性炎症、吸烟或采血后未及时避光冷藏/加稳定剂导致氧化也可引起假性偏低。不能单独凭此值确诊缺乏，须由医生结合症状与采样条件综合判断。'
          : '2.0–4.0 mg/L（0.20–0.40 mg/dL）多属偏低或边缘不足区间，易受近期果蔬摄入少、吸烟或样本保存影响。如需补充应先咨询医生，切勿盲目大剂量服用。',
      elevatedAlertTitle: '明显偏高区间（> 20.0 mg/L）· 多见于补充后',
      elevatedAlertBody:
        '高于 20.0 mg/L（> 2.00 mg/dL）常与近期口服大剂量补充剂或静脉输注有关。虽多经尿液排出，但长期大剂量补充仍可能引起胃肠不适，并增加易感人群草酸肾结石或铁吸收过载风险，补充须遵医嘱。',
      stabilityAndSafetyTitle:
        '受近期摄入、吸烟、炎症与样本氧化影响大 · 补充须遵医嘱',
      stabilityAndSafetyBody:
        '血浆抗坏血酸水平受近期饮食与补充剂摄入波动明显，吸烟及急慢性炎症可拉低测定值，且抗坏血酸极易氧化（采血后延迟处理、室温或光照可致假性偏低）。单次结果不能确诊缺乏或过量；各实验室参考区间不同，仅供参考，不能替代医生判断。',
      bands: {
        deficient: '缺乏提示区间（< 2.0 mg/L）',
        low: '偏低参考区间（2.0 – 4.0 mg/L）',
        sufficient: '多属充足区间（> 4.0 – 20.0 mg/L）',
        elevated: '明显偏高区间（> 20.0 mg/L）',
      } as Record<VitaminCBand, string>,
      refSectionTitle: '血浆维生素 C（抗坏血酸）常见参考分级与对照表',
      refSectionSubtitle:
        '常见参考分级以 < 2.0 mg/L（< 11.36 µmol/L）提示缺乏、2.0–4.0 mg/L 为偏低、> 4.0 mg/L（成人常见参考区间约 4–20 mg/L，即 0.4–2.0 mg/dL）多属充足；不同实验室与检测方法参考区间存在差异，请以化验单为准。',
      tableTitle: '血浆维生素 C（抗坏血酸）常见参考分级对照表',
      colCategory: '参考分级',
      colMgL: 'mg/L',
      colMgDl: 'mg/dL',
      colUmolL: 'µmol/L',
      colNote: '临床提示（仅供参考）',
      rowLabels: {
        deficient: '提示缺乏',
        low: '偏低区间',
        sufficient: '多属充足',
        elevated: '明显偏高',
      } as Record<VitaminCBand, string>,
      rowNotes: {
        deficient:
          '< 2.0 mg/L（< 0.20 mg/dL，< 11.36 µmol/L），提示维生素 C 缺乏风险，但须排除急性炎症、吸烟及样本氧化造成的假性偏低，不能单独确诊。',
        low: '2.0 – 4.0 mg/L（0.20 – 0.40 mg/dL，11.36 – 22.71 µmol/L），属于偏低/边缘不足范围，常受近期膳食摄入、吸烟或慢性炎症影响。',
        sufficient:
          '> 4.0 – 20.0 mg/L（> 0.40 – 2.00 mg/dL），成人多属充足参考区间（各实验室上限略有差异），仍可能随近期饮食摄入波动。',
        elevated:
          '> 20.0 mg/L（> 2.00 mg/dL，> 113.56 µmol/L），常见于近期大剂量补充或静脉给药后；不能单独确诊过量，大剂量补充须遵医嘱。',
      } as Record<VitaminCBand, string>,
      formulaSectionTitle: '换算系数口径与临床注意事项',
      caveats: [
        {
          title: '换算系数口径（1 mg/L ≈ 5.678 µmol/L）',
          desc: `按抗坏血酸（维生素 C）分子量约 ${VITAMIN_C_MOLECULAR_WEIGHT} g/mol 取临床常用换算系数：1 mg/L ≈ ${VITAMIN_C_UMOL_PER_MG_L} µmol/L（理论比值 1000/${VITAMIN_C_MOLECULAR_WEIGHT} ≈ 5.6779），1 mg/dL = 10 mg/L ≈ ${VITAMIN_C_UMOL_PER_MG_DL} µmol/L；反向 1 µmol/L ≈ ${VITAMIN_C_MG_L_PER_UMOL.toFixed(4)} mg/L。`,
        },
        {
          title: '受近期摄入、吸烟与炎症影响大',
          desc: '血浆维生素 C 会随近期饮食或补充剂明显波动，吸烟者因氧化消耗增加而常偏低，急慢性炎症期间血浆水平亦可一过性降低，解读须结合空腹状态与病史。',
        },
        {
          title: '样本保存极易氧化 · 影响测定准确性',
          desc: '抗坏血酸在室温、光照或未及时分离稳定（如加偏磷酸等稳定剂并避光冷藏）时极易氧化降解，可能导致结果假性偏低，不能仅凭单次数值确诊缺乏。',
        },
        {
          title: '不能单独确诊 · 补充须遵医嘱 · 参考区间因实验室而异',
          desc: '不同医院和检测方法参考区间有所差异。单次检测不能单独确诊缺乏或过量；高剂量补充有胃肠刺激及草酸结石等风险，补充方案须遵医嘱，本工具仅供参考，不能替代医生判断。',
        },
      ],
      reportTitle: 'DevToolBox 血浆维生素 C（抗坏血酸）单位换算报告',
      reportResultPrefix: '血浆维生素 C（抗坏血酸）换算结果',
      reportBandPrefix: '参考分级定位',
      reportBasisLine: `换算系数口径：抗坏血酸分子量 ≈ ${VITAMIN_C_MOLECULAR_WEIGHT} g/mol · 1 mg/L ≈ ${VITAMIN_C_UMOL_PER_MG_L} µmol/L · 1 mg/dL = 10 mg/L ≈ ${VITAMIN_C_UMOL_PER_MG_DL} µmol/L`,
      reportDisclaimer:
        '免责声明：血浆维生素 C 受近期摄入、吸烟、炎症与样本保存（易氧化）影响大，不能单独确诊缺乏或过量，补充须遵医嘱。参考区间因实验室而异，仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的维生素 C 单位。',
        empty_value: '请输入血浆维生素 C 数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '血浆维生素 C 数值必须大于 0。',
        value_out_of_range: `请输入有效范围：${MIN_VITAMIN_C_MG_L}–${MAX_VITAMIN_C_MG_L} mg/L（${MIN_VITAMIN_C_MG_DL}–${MAX_VITAMIN_C_MG_DL} mg/dL，${MIN_VITAMIN_C_UMOL_L}–${MAX_VITAMIN_C_UMOL_L} µmol/L）。`,
      } as Record<VitaminCErrorCode, string>,
    }
  }, [language, unit, data?.band])

  const handleUnitSwitch = (nextUnit: VitaminCUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertVitaminC(parsed, unit, nextUnit)
      setValue(formatInputForUnit(converted, nextUnit))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: VitaminCPreset) => {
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
                {VITAMIN_C_UNIT_OPTIONS.map(opt => (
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
                htmlFor="vitamin-c-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="vitamin-c-value-input"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {VITAMIN_C_UNIT_OPTIONS.find(u => u.id === unit)?.label}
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
                    <Info className="w-4 h-4 text-sky-600 dark:text-sky-400 flex-shrink-0 mt-0.5" />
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
                      {ui.stabilityAndSafetyTitle}
                    </div>
                    <p className="leading-relaxed">
                      {ui.stabilityAndSafetyBody}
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
                    <th className="py-2 pr-3 font-medium">{ui.colMgL}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colMgDl}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colUmolL}</th>
                    <th className="py-2 font-medium">{ui.colNote}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                  {VITAMIN_C_REFERENCE_RANGES.map(row => {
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
