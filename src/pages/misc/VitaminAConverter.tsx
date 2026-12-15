import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  MAX_VITAMIN_A_UG_DL,
  MAX_VITAMIN_A_UG_L,
  MAX_VITAMIN_A_UMOL_L,
  MIN_VITAMIN_A_UG_DL,
  MIN_VITAMIN_A_UG_L,
  MIN_VITAMIN_A_UMOL_L,
  VITAMIN_A_MARKED_LOW_MAX_UG_DL,
  VITAMIN_A_MILD_HIGH_MAX_UG_DL,
  VITAMIN_A_MOLECULAR_WEIGHT,
  VITAMIN_A_NORMAL_HIGH_UG_DL,
  VITAMIN_A_NORMAL_LOW_UG_DL,
  VITAMIN_A_REFERENCE_RANGES,
  VITAMIN_A_UG_DL_PER_UMOL,
  VITAMIN_A_UG_L_PER_UG_DL,
  VITAMIN_A_UMOL_PER_UG_DL,
  VITAMIN_A_UMOL_PER_UG_L,
  convertVitaminA,
  parseAndCalculateVitaminA,
  type VitaminABand,
  type VitaminAErrorCode,
  type VitaminAUnit,
} from '../../lib/vitaminAConverter'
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

interface VitaminAPreset {
  id:
    | 'marked_low_8ugdl'
    | 'low_15ugdl'
    | 'normal_40ugdl'
    | 'normal_350ugl'
    | 'high_4umol'
  unit: VitaminAUnit
  value: string
}

const PRESETS: readonly VitaminAPreset[] = [
  { id: 'marked_low_8ugdl', unit: 'ug_dl', value: '8' },
  { id: 'low_15ugdl', unit: 'ug_dl', value: '15' },
  { id: 'normal_40ugdl', unit: 'ug_dl', value: '40' },
  { id: 'normal_350ugl', unit: 'ug_l', value: '350' },
  { id: 'high_4umol', unit: 'umol_l', value: '4.0' },
] as const

const DEFAULT_PRESET = PRESETS[2]

const BAND_BADGE_COLORS: Record<VitaminABand, string> = {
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
  band: VitaminABand
  min: number
  max: number
  startPct: number
  widthPct: number
  color: string
  title: string
}

const SPECTRUM_MAX_DISPLAY_UG_DL = 150

const SPECTRUM_SEGMENTS: readonly SpectrumSegment[] = [
  {
    band: 'marked_low',
    min: MIN_VITAMIN_A_UG_DL,
    max: VITAMIN_A_MARKED_LOW_MAX_UG_DL,
    startPct: 0,
    widthPct: 16,
    color: 'bg-rose-500',
    title: '< 10.0 µg/dL',
  },
  {
    band: 'low',
    min: VITAMIN_A_MARKED_LOW_MAX_UG_DL,
    max: VITAMIN_A_NORMAL_LOW_UG_DL,
    startPct: 16,
    widthPct: 16,
    color: 'bg-amber-400',
    title: '10.0 – < 20.0 µg/dL',
  },
  {
    band: 'normal',
    min: VITAMIN_A_NORMAL_LOW_UG_DL,
    max: VITAMIN_A_NORMAL_HIGH_UG_DL,
    startPct: 32,
    widthPct: 34,
    color: 'bg-emerald-500',
    title: '20.0 – 60.0 µg/dL',
  },
  {
    band: 'mild_high',
    min: VITAMIN_A_NORMAL_HIGH_UG_DL,
    max: VITAMIN_A_MILD_HIGH_MAX_UG_DL,
    startPct: 66,
    widthPct: 17,
    color: 'bg-amber-400',
    title: '> 60.0 – 100.0 µg/dL',
  },
  {
    band: 'marked_high',
    min: VITAMIN_A_MILD_HIGH_MAX_UG_DL,
    max: SPECTRUM_MAX_DISPLAY_UG_DL,
    startPct: 83,
    widthPct: 17,
    color: 'bg-rose-500',
    title: '> 100.0 µg/dL',
  },
] as const

const SPECTRUM_TICKS: readonly { pct: number; label: string }[] = [
  { pct: 0, label: '0.5' },
  { pct: 16, label: '10' },
  { pct: 32, label: '20' },
  { pct: 66, label: '60' },
  { pct: 83, label: '100' },
  { pct: 100, label: '150+' },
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

const VITAMIN_A_UNIT_OPTIONS: readonly {
  id: VitaminAUnit
  label: string
}[] = [
  { id: 'ug_dl', label: 'µg/dL' },
  { id: 'ug_l', label: 'µg/L' },
  { id: 'umol_l', label: 'µmol/L' },
]

function formatInputForUnit(val: number, unit: VitaminAUnit): string {
  if (unit === 'ug_dl') return Number(val.toFixed(2)).toString()
  if (unit === 'ug_l') return Number(val.toFixed(1)).toString()
  return Number(val.toFixed(4)).toString()
}

export default function VitaminAConverter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<VitaminAUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculateVitaminA({ value, unit }),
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
          'Serum Vitamin A (retinol) reference ranges vary across laboratories and age groups (commonly ~20–60 µg/dL in adults; < 20 µg/dL suggests deficiency). Serum retinol is affected by systemic inflammation and retinol-binding protein (RBP) levels, and remains stable while liver stores are adequate. Excess Vitamin A during pregnancy carries teratogenic risk—supplementation must follow medical advice.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          marked_low_8ugdl: '8 µg/dL (Markedly Low)',
          low_15ugdl: '15 µg/dL (Deficiency Hint)',
          normal_40ugdl: '40 µg/dL (Normal)',
          normal_350ugl: '350 µg/L (Normal)',
          high_4umol: '4.0 µmol/L (Excess Risk)',
        } as Record<VitaminAPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle:
          'Vitamin A (Retinol) Converter (µg/dL ↔ µg/L ↔ µmol/L)',
        unitLabel: 'Serum Retinol Input Unit',
        inputLabel: 'Serum Vitamin A (Retinol) Value',
        inputHint:
          unit === 'ug_dl'
            ? `Valid range: ${MIN_VITAMIN_A_UG_DL}–${MAX_VITAMIN_A_UG_DL} µg/dL · 1 µg/dL = ${VITAMIN_A_UG_L_PER_UG_DL} µg/L ≈ ${VITAMIN_A_UMOL_PER_UG_DL} µmol/L`
            : unit === 'ug_l'
              ? `Valid range: ${MIN_VITAMIN_A_UG_L}–${MAX_VITAMIN_A_UG_L} µg/L · 1 µg/L ≈ ${VITAMIN_A_UMOL_PER_UG_L} µmol/L`
              : `Valid range: ${MIN_VITAMIN_A_UMOL_L}–${MAX_VITAMIN_A_UMOL_L} µmol/L · 1 µmol/L ≈ ${VITAMIN_A_UG_DL_PER_UMOL.toFixed(2)} µg/dL`,
        resultsTitle: 'Converted Values & Reference Tier',
        factorLabels: {
          ug_dl: `1 µg/dL = 10 µg/L`,
          ug_l: `µg/dL × 10`,
          umol_l: `µg/dL × ${VITAMIN_A_UMOL_PER_UG_DL}`,
        },
        spectrumTitle: 'Reference Scale (µg/dL, piecewise)',
        lowAlertTitle:
          data?.band === 'marked_low'
            ? 'Markedly Low Serum Retinol (< 10.0 µg/dL)'
            : 'Below Typical Range · Deficiency Hint (< 20.0 µg/dL)',
        lowAlertBody:
          'Serum retinol below 20 µg/dL (< 0.698 µmol/L) may indicate Vitamin A deficiency, fat malabsorption, or an acute-phase inflammatory response lowering retinol-binding protein (RBP). Always interpret alongside CRP/AGP inflammation markers and clinical signs with a physician.',
        mildHighAlertTitle: 'Mildly Elevated (> 60.0 – 100.0 µg/dL)',
        mildHighAlertBody:
          'Values above 60 µg/dL may reflect high intake, supplement use, or renal impairment (reduced RBP catabolism). Review diet and supplement dosages with a clinician.',
        markedHighAlertTitle:
          'Markedly Elevated (> 100.0 µg/dL) · Excess & Pregnancy Teratogenic Warning',
        markedHighAlertBody:
          'High serum retinol (> 100 µg/dL) may indicate hypervitaminosis A or excessive preformed Vitamin A intake. Excess Vitamin A carries severe teratogenic risk during pregnancy and hepatotoxicity risk—stop self-supplementation and consult a physician promptly.',
        clinicalCaveatTitle:
          'Inflammation, RBP, Liver Reserves & Pregnancy Safety Caveat',
        clinicalCaveatBody:
          'Serum retinol drops during inflammation because retinol-binding protein (RBP) is a negative acute-phase protein, and stays normal as long as liver reserves remain adequate. Excess Vitamin A in pregnancy is teratogenic—never self-supplement high doses; reference ranges vary by lab and age and cannot replace medical judgment.',
        bands: {
          marked_low: 'Markedly Low (< 10.0 µg/dL)',
          low: 'Deficiency Hint (10.0 – < 20.0 µg/dL)',
          normal: 'Common Reference (20.0 – 60.0 µg/dL)',
          mild_high: 'Mildly Elevated (> 60.0 – 100.0 µg/dL)',
          marked_high: 'Markedly Elevated (> 100.0 µg/dL)',
        } as Record<VitaminABand, string>,
        refSectionTitle: 'Common Serum Vitamin A (Retinol) Reference Tiers',
        refSectionSubtitle:
          'Typical serum retinol intervals are roughly 20–60 µg/dL (200–600 µg/L, ~0.698–2.094 µmol/L) in adults, with < 20 µg/dL suggesting deficiency; infants and children often have slightly lower cutoffs. Reference ranges vary by laboratory and age—always follow your lab report.',
        tableTitle: 'Serum Vitamin A (Retinol) Reference Tier Table',
        colCategory: 'Tier / Category',
        colUgDl: 'µg/dL',
        colUgL: 'µg/L',
        colUmolL: 'µmol/L',
        colNote: 'Clinical Context (Reference Only)',
        rowLabels: {
          marked_low: 'Markedly Low',
          low: 'Deficiency Hint',
          normal: 'Common Reference',
          mild_high: 'Mildly Elevated',
          marked_high: 'Markedly Elevated',
        } as Record<VitaminABand, string>,
        rowNotes: {
          marked_low:
            '< 10.0 µg/dL (< 0.349 µmol/L); high risk of severe Vitamin A deficiency (xerophthalmia/night blindness risk), malabsorption, or severe acute inflammation. Needs prompt medical evaluation.',
          low: '10.0 – < 20.0 µg/dL (0.349 – < 0.698 µmol/L); suggests Vitamin A deficiency/insufficiency or inflammation-induced RBP reduction (note infants/children may have lower lab limits).',
          normal:
            'Common adult reference range (~20–60 µg/dL; varies by lab and age). Because serum levels stay homeostatic while liver stores are adequate, normal serum does not rule out early store depletion.',
          mild_high:
            '> 60.0 – 100.0 µg/dL (> 2.094 – 3.490 µmol/L); may occur with supplement intake, high liver-rich diet, or chronic kidney disease. Review supplements with a physician.',
          marked_high:
            '> 100.0 µg/dL (> 3.490 µmol/L); raises concern for Vitamin A excess/toxicity. Preformed Vitamin A excess poses teratogenic risk in pregnancy—seek medical advice.',
        } as Record<VitaminABand, string>,
        formulaSectionTitle: 'Conversion Basis & Clinical Caveats',
        caveats: [
          {
            title: 'Standard Retinol Conversion Factors (0.0349 / 0.00349)',
            desc: `Based on retinol molecular weight (~${VITAMIN_A_MOLECULAR_WEIGHT} g/mol): 1 µg/dL ≈ ${VITAMIN_A_UMOL_PER_UG_DL} µmol/L (10/${VITAMIN_A_MOLECULAR_WEIGHT} ≈ 0.03491), 1 µg/L ≈ ${VITAMIN_A_UMOL_PER_UG_L} µmol/L (1/${VITAMIN_A_MOLECULAR_WEIGHT} ≈ 0.003491), and 1 µg/dL = ${VITAMIN_A_UG_L_PER_UG_DL} µg/L; inversely 1 µmol/L ≈ ${VITAMIN_A_UG_DL_PER_UMOL.toFixed(2)} µg/dL.`,
          },
          {
            title: 'Inflammation, RBP & Liver Reserve Buffering',
            desc: 'Serum retinol travels bound to retinol-binding protein (RBP) and transthyretin. Acute/chronic inflammation lowers RBP and transiently depresses serum retinol; meanwhile, adequate liver stores keep serum levels in the normal range until reserves are nearly depleted.',
          },
          {
            title: 'Pregnancy Teratogenic Risk · Medical Guidance Required',
            desc: 'Excess preformed Vitamin A (retinol/retinoic acid) during pregnancy is teratogenic and can also cause liver toxicity. Never take high-dose Vitamin A supplements without medical supervision.',
          },
          {
            title: 'Lab Ranges Vary by Age & Assay · Reference Only',
            desc: 'Reference intervals (~20–60 µg/dL, < 20 µg/dL suggesting deficiency) differ by laboratory, method, and age group. This tool is for reference only and cannot replace physician judgment.',
          },
        ],
        reportTitle: 'DevToolBox Serum Vitamin A (Retinol) Conversion Report',
        reportResultPrefix: 'Converted Serum Vitamin A (Retinol)',
        reportBandPrefix: 'Reference Tier',
        reportBasisLine: `Conversion Basis: Retinol MW ≈ ${VITAMIN_A_MOLECULAR_WEIGHT} g/mol · 1 µg/dL ≈ ${VITAMIN_A_UMOL_PER_UG_DL} µmol/L · 1 µg/L ≈ ${VITAMIN_A_UMOL_PER_UG_L} µmol/L · 1 µg/dL = ${VITAMIN_A_UG_L_PER_UG_DL} µg/L`,
        reportDisclaimer:
          'Disclaimer: Serum retinol is influenced by inflammation and RBP, remains stable while liver stores are adequate, and excess Vitamin A carries teratogenic risk in pregnancy—follow medical advice. Reference ranges vary by lab and age; for reference only, cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported Vitamin A unit.',
          empty_value: 'Please enter a serum Vitamin A value.',
          invalid_value: 'Please enter a valid numeric Vitamin A value.',
          non_positive_value: 'Vitamin A value must be greater than 0.',
          value_out_of_range: `Vitamin A must be between ${MIN_VITAMIN_A_UG_DL}–${MAX_VITAMIN_A_UG_DL} µg/dL (${MIN_VITAMIN_A_UG_L}–${MAX_VITAMIN_A_UG_L} µg/L, ${MIN_VITAMIN_A_UMOL_L}–${MAX_VITAMIN_A_UMOL_L} µmol/L).`,
        } as Record<VitaminAErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の判断に代わるものではありません・基準範囲は検査機関により異なります',
        disclaimerBody:
          '血清ビタミン A（レチノール）の基準範囲は検査機関や年齢により異なります（成人の一般的な目安は約 20–60 µg/dL、< 20 µg/dL は欠乏示唆）。血清レチノール値は炎症やレチノール結合蛋白（RBP）の影響を受け、肝臓の貯蔵量が十分な間は正常域に保たれます。妊娠中の過剰摂取には催奇形性リスクがあるため、補充は必ず医師の指示に従ってください。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          marked_low_8ugdl: '8 µg/dL（著明低値例）',
          low_15ugdl: '15 µg/dL（欠乏示唆）',
          normal_40ugdl: '40 µg/dL（一般的範囲）',
          normal_350ugl: '350 µg/L（一般的範囲）',
          high_4umol: '4.0 µmol/L（過剰注意）',
        } as Record<VitaminAPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle:
          'ビタミン A（レチノール）単位換算（µg/dL ↔ µg/L ↔ µmol/L）',
        unitLabel: '血清ビタミン A 入力単位',
        inputLabel: '血清ビタミン A（レチノール）実測値',
        inputHint:
          unit === 'ug_dl'
            ? `有効範囲: ${MIN_VITAMIN_A_UG_DL}–${MAX_VITAMIN_A_UG_DL} µg/dL · 1 µg/dL = ${VITAMIN_A_UG_L_PER_UG_DL} µg/L ≈ ${VITAMIN_A_UMOL_PER_UG_DL} µmol/L`
            : unit === 'ug_l'
              ? `有効範囲: ${MIN_VITAMIN_A_UG_L}–${MAX_VITAMIN_A_UG_L} µg/L · 1 µg/L ≈ ${VITAMIN_A_UMOL_PER_UG_L} µmol/L`
              : `有効範囲: ${MIN_VITAMIN_A_UMOL_L}–${MAX_VITAMIN_A_UMOL_L} µmol/L · 1 µmol/L ≈ ${VITAMIN_A_UG_DL_PER_UMOL.toFixed(2)} µg/dL`,
        resultsTitle: '換算結果と参考区分',
        factorLabels: {
          ug_dl: `1 µg/dL = 10 µg/L`,
          ug_l: `µg/dL × 10`,
          umol_l: `µg/dL × ${VITAMIN_A_UMOL_PER_UG_DL}`,
        },
        spectrumTitle: '参考スケール (µg/dL・区間分割)',
        lowAlertTitle:
          data?.band === 'marked_low'
            ? '著明低値域（< 10.0 µg/dL）'
            : '欠乏示唆・低値域（< 20.0 µg/dL）',
        lowAlertBody:
          '20 µg/dL 未満（< 0.698 µmol/L）はビタミン A 欠乏、脂肪吸収不良、または急性炎症に伴うレチノール結合蛋白（RBP）低下を反映する場合があります。炎症マーカー（CRP 等）や臨床所見とあわせ医師の評価を受けてください。',
        mildHighAlertTitle: '軽度高値域（> 60.0 – 100.0 µg/dL）',
        mildHighAlertBody:
          '60 µg/dL を超える値はサプリメント摂取、食事からの多量摂取、または腎機能低下に伴う RBP 代謝低下などでみられることがあります。摂取状況について医師にご相談ください。',
        markedHighAlertTitle:
          '高値域（> 100.0 µg/dL）・過剰症および妊娠中の催奇形性注意',
        markedHighAlertBody:
          '100 µg/dL を超える値はビタミン A 過剰症の可能性があり注意が必要です。妊娠中のビタミン A 過剰摂取には催奇形性リスクや肝障害リスクがあるため、自己判断での補充を中止し速やかに医師にご相談ください。',
        clinicalCaveatTitle:
          '炎症・RBP・肝臓貯蔵と妊娠中の催奇形性リスクに関する注意',
        clinicalCaveatBody:
          '血清レチノールは炎症や RBP 値の低下で見かけ上低く出ることがあり、逆に肝臓の貯蔵が十分な間は正常範囲に維持されます。妊娠中の過剰摂取は催奇形性リスクがあるため補充は必ず医師の指示に従ってください。基準範囲は検査機関・年齢により異なり、医師の判断に代わるものではありません。',
        bands: {
          marked_low: '著明低値域（< 10.0 µg/dL）',
          low: '欠乏示唆域（10.0 – < 20.0 µg/dL）',
          normal: '一般的参考範囲（20.0 – 60.0 µg/dL）',
          mild_high: '軽度高値域（> 60.0 – 100.0 µg/dL）',
          marked_high: '著明高値域（> 100.0 µg/dL）',
        } as Record<VitaminABand, string>,
        refSectionTitle: '血清ビタミン A（レチノール）の一般的な参考区分と対照表',
        refSectionSubtitle:
          '成人血清レチノールの一般的な参考範囲は約 20–60 µg/dL（200–600 µg/L、約 0.698–2.094 µmol/L）、20 µg/dL 未満で欠乏示唆とされますが、小児や検査機関・測定法により異なります。検査報告書の基準値をご参照ください。',
        tableTitle: '血清ビタミン A（レチノール）参考区分対照表',
        colCategory: '参考区分',
        colUgDl: 'µg/dL',
        colUgL: 'µg/L',
        colUmolL: 'µmol/L',
        colNote: '補足説明（参考用）',
        rowLabels: {
          marked_low: '著明低値',
          low: '欠乏示唆',
          normal: '一般的範囲',
          mild_high: '軽度高値',
          marked_high: '著明高値',
        } as Record<VitaminABand, string>,
        rowNotes: {
          marked_low:
            '10.0 µg/dL 未満（< 0.349 µmol/L）。重度欠乏（夜盲症・眼球乾燥リスク）、吸収不良、強い炎症に伴う RBP 低下などの可能性があり医師の診察が必要です。',
          low: '10.0 – < 20.0 µg/dL（0.349 – < 0.698 µmol/L）。ビタミン A 欠乏・不足を示唆しますが、小児では低めのことがあり、炎症による一時的低下も考慮します。',
          normal:
            '成人の一般的な参考範囲（約 20–60 µg/dL、施設・年齢差あり）。肝臓の貯蔵が十分な間は血清値が正常に保たれるため、早期の貯蔵低下を完全に否定するものではありません。',
          mild_high:
            '> 60.0 – 100.0 µg/dL（> 2.094 – 3.490 µmol/L）。サプリメントや腎機能低下などで上昇することがあり、医師に摂取歴を相談してください。',
          marked_high:
            '> 100.0 µg/dL（> 3.490 µmol/L）。過剰症リスクが高まる領域です。妊娠中のビタミン A 過剰は催奇形性リスクがあるため、自己判断で補充せず医師にご相談ください。',
        } as Record<VitaminABand, string>,
        formulaSectionTitle: '換算係数口径と臨床上の注意点',
        caveats: [
          {
            title: '標準的な換算係数口径（0.0349 / 0.00349）',
            desc: `レチノール分子量（約 ${VITAMIN_A_MOLECULAR_WEIGHT} g/mol）に基づき、1 µg/dL ≈ ${VITAMIN_A_UMOL_PER_UG_DL} µmol/L（10/${VITAMIN_A_MOLECULAR_WEIGHT} ≈ 0.03491）、1 µg/L ≈ ${VITAMIN_A_UMOL_PER_UG_L} µmol/L（1/${VITAMIN_A_MOLECULAR_WEIGHT} ≈ 0.003491）、1 µg/dL = ${VITAMIN_A_UG_L_PER_UG_DL} µg/L、逆換算 1 µmol/L ≈ ${VITAMIN_A_UG_DL_PER_UMOL.toFixed(2)} µg/dL を採用しています。`,
          },
          {
            title: '炎症・RBP の影響と肝臓貯蔵の恒常性',
            desc: '血清レチノールは RBP と結合して運ばれるため、炎症時は RBP 低下により見かけ上低下します。また肝臓貯蔵が十分にある間は血清値が正常範囲に維持されます。',
          },
          {
            title: '妊娠中の過剰摂取による催奇形性リスク・医師指導必須',
            desc: '動物性ビタミン A（レチノール）の妊娠中の過剰摂取は胎児の催奇形性リスクや肝障害につながります。補充は必ず医師の指導に従ってください。',
          },
          {
            title: '基準範囲は検査機関・年齢により異なる・医師判断の代替不可',
            desc: '基準範囲（目安約 20–60 µg/dL、< 20 µg/dL で欠乏示唆）は検査機関や年齢により異なります。本ツールは参考用であり、医師の判断に代わるものではありません。',
          },
        ],
        reportTitle:
          'DevToolBox 血清ビタミン A（レチノール）単位換算レポート',
        reportResultPrefix: '換算結果（血清ビタミン A / レチノール）',
        reportBandPrefix: '参考区分',
        reportBasisLine: `換算係数口径: レチノール分子量 ≈ ${VITAMIN_A_MOLECULAR_WEIGHT} g/mol · 1 µg/dL ≈ ${VITAMIN_A_UMOL_PER_UG_DL} µmol/L · 1 µg/L ≈ ${VITAMIN_A_UMOL_PER_UG_L} µmol/L · 1 µg/dL = ${VITAMIN_A_UG_L_PER_UG_DL} µg/L`,
        reportDisclaimer:
          '免責事項: 血清レチノールは炎症や RBP の影響を受け、肝臓貯蔵が十分な間は正常域を維持します。妊娠中の過剰摂取には催奇形性リスクがあるため医師の指示に従ってください。基準範囲は検査機関により異なり、医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応のビタミン A 単位です。',
          empty_value: '血清ビタミン A の値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_VITAMIN_A_UG_DL}–${MAX_VITAMIN_A_UG_DL} µg/dL（${MIN_VITAMIN_A_UG_L}–${MAX_VITAMIN_A_UG_L} µg/L、${MIN_VITAMIN_A_UMOL_L}–${MAX_VITAMIN_A_UMOL_L} µmol/L）です。`,
        } as Record<VitaminAErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 参考区间因实验室与年龄而异',
      disclaimerBody:
        '血清维生素 A（视黄醇）参考区间因医院实验室与年龄段而异（成人常见约 20–60 µg/dL，< 20 µg/dL 提示缺乏）。血清视黄醇受急性/慢性炎症与视黄醇结合蛋白（RBP）水平影响，且在肝脏储备充足时血清水平可维持正常；孕期过量摄入有明确致畸风险，任何补充方案须遵医嘱。本结果仅供参考，不能替代医生判断。',
      presetsLabel: '快捷预设',
      presetNames: {
        marked_low_8ugdl: '8 µg/dL（显著缺乏）',
        low_15ugdl: '15 µg/dL（提示缺乏）',
        normal_40ugdl: '40 µg/dL（常见正常）',
        normal_350ugl: '350 µg/L（常见正常）',
        high_4umol: '4.0 µmol/L（过量警示）',
      } as Record<VitaminAPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle:
        '维生素 A（视黄醇）三单位双向换算（µg/dL ↔ µg/L ↔ µmol/L）',
      unitLabel: '血清视黄醇输入单位',
      inputLabel: '血清维生素 A（视黄醇）实测值',
      inputHint:
        unit === 'ug_dl'
          ? `有效范围：${MIN_VITAMIN_A_UG_DL}–${MAX_VITAMIN_A_UG_DL} µg/dL · 1 µg/dL = ${VITAMIN_A_UG_L_PER_UG_DL} µg/L ≈ ${VITAMIN_A_UMOL_PER_UG_DL} µmol/L`
          : unit === 'ug_l'
            ? `有效范围：${MIN_VITAMIN_A_UG_L}–${MAX_VITAMIN_A_UG_L} µg/L · 1 µg/L ≈ ${VITAMIN_A_UMOL_PER_UG_L} µmol/L`
            : `有效范围：${MIN_VITAMIN_A_UMOL_L}–${MAX_VITAMIN_A_UMOL_L} µmol/L · 1 µmol/L ≈ ${VITAMIN_A_UG_DL_PER_UMOL.toFixed(2)} µg/dL`,
      resultsTitle: '换算结果与参考分级定位',
      factorLabels: {
        ug_dl: `1 µg/dL = 10 µg/L`,
        ug_l: `µg/dL × 10`,
        umol_l: `µg/dL × ${VITAMIN_A_UMOL_PER_UG_DL}`,
      },
      spectrumTitle: '参考刻度 (µg/dL·分段刻度)',
      lowAlertTitle:
        data?.band === 'marked_low'
          ? '显著偏低区间（< 10.0 µg/dL · 高度缺乏风险）'
          : '偏低参考区间（< 20.0 µg/dL · 提示缺乏）',
      lowAlertBody:
        '血清视黄醇低于 20 µg/dL（< 0.698 µmol/L）提示维生素 A 缺乏风险，亦可见于脂肪吸收不良或急性炎症期视黄醇结合蛋白（RBP）合成下降导致的假性偏低。须结合炎症指标（如 CRP）及临床表现由医生评估，切勿自行盲目大剂量补充。',
      mildHighAlertTitle: '轻度偏高区间（> 60.0 – 100.0 µg/dL）',
      mildHighAlertBody:
        '高于 60 µg/dL 可见于膳食或补充剂摄入偏多、或肾功能异常导致 RBP 代谢减慢。建议结合补充剂用量与肝肾功能由医生评估。',
      markedHighAlertTitle:
        '明显升高区间（> 100.0 µg/dL）· 过量毒性与孕期致畸风险警示',
      markedHighAlertBody:
        '血清视黄醇显著升高提示维生素 A 过量或蓄积中毒风险。尤其孕期过量摄入视黄醇具有致畸风险并可导致肝损伤，切勿自行服用补充剂，请及时停用非医嘱制剂并就医评估。',
      clinicalCaveatTitle:
        '炎症与 RBP 影响 · 肝脏储备稳态 · 孕期致畸风险须遵医嘱',
      clinicalCaveatBody:
        '血清视黄醇受急性/慢性炎症与视黄醇结合蛋白（RBP）影响可偏低，而在肝脏储备充足时血清水平常可维持正常（未必能早期反映储备下降）。孕期过量摄入维生素 A 有致畸风险，补充须遵医嘱。各实验室与年龄段参考区间不同，仅供参考，不能替代医生判断。',
      bands: {
        marked_low: '显著偏低（< 10.0 µg/dL）',
        low: '提示缺乏（10.0 – < 20.0 µg/dL）',
        normal: '常见参考范围（20.0 – 60.0 µg/dL）',
        mild_high: '轻度偏高（> 60.0 – 100.0 µg/dL）',
        marked_high: '明显升高（> 100.0 µg/dL）',
      } as Record<VitaminABand, string>,
      refSectionTitle: '血清维生素 A（视黄醇）常见参考分级与对照表',
      refSectionSubtitle:
        '成人血清视黄醇常见参考区间约为 20–60 µg/dL（200–600 µg/L，约 0.698–2.094 µmol/L），< 20 µg/dL 提示缺乏；婴幼儿及儿童参考范围常略低，且不同实验室检测方法存在差异，请以化验单所附参考区间为准。',
      tableTitle: '血清维生素 A（视黄醇）常见参考分级对照表',
      colCategory: '参考分级',
      colUgDl: 'µg/dL',
      colUgL: 'µg/L',
      colUmolL: 'µmol/L',
      colNote: '临床提示（仅供参考）',
      rowLabels: {
        marked_low: '显著偏低',
        low: '提示缺乏',
        normal: '常见参考',
        mild_high: '轻度偏高',
        marked_high: '明显升高',
      } as Record<VitaminABand, string>,
      rowNotes: {
        marked_low:
          '< 10.0 µg/dL（< 0.349 µmol/L），提示较重维生素 A 缺乏风险（如夜盲、眼干燥症风险）、吸收不良或重度炎症伴 RBP 降低，须尽快由医生评估。',
        low: '10.0 – < 20.0 µg/dL（0.349 – < 0.698 µmol/L），提示维生素 A 缺乏或边缘不足，亦受炎症/RBP 下降影响（儿童参考下限因年龄而异）。',
        normal:
          '成人常见参考范围约 20–60 µg/dL；各实验室与年龄段有差异。肝脏储备充足时血清水平可维持正常，故血清正常不代表储备绝对充裕。',
        mild_high:
          '> 60.0 – 100.0 µg/dL（> 2.094 – 3.490 µmol/L），常见于补充剂摄入、高动物肝脏饮食或肾功能不全伴 RBP 升高，建议由医生核查用药与饮食。',
        marked_high:
          '> 100.0 µg/dL（> 3.490 µmol/L），提示维生素 A 过量风险。孕期过量有明确致畸风险，并可伴肝损伤，切勿自行补充，须遵医嘱处理。',
      } as Record<VitaminABand, string>,
      formulaSectionTitle: '换算系数口径与临床注意事项',
      caveats: [
        {
          title: '换算系数口径（1 µg/dL ≈ 0.0349 µmol/L · 1 µg/L ≈ 0.00349 µmol/L）',
          desc: `按视黄醇分子量约 ${VITAMIN_A_MOLECULAR_WEIGHT} g/mol 取临床常用换算系数：1 µg/dL ≈ ${VITAMIN_A_UMOL_PER_UG_DL} µmol/L（理论比值 10/${VITAMIN_A_MOLECULAR_WEIGHT} ≈ 0.03491），1 µg/L ≈ ${VITAMIN_A_UMOL_PER_UG_L} µmol/L（理论比值 1/${VITAMIN_A_MOLECULAR_WEIGHT} ≈ 0.003491），1 µg/dL = ${VITAMIN_A_UG_L_PER_UG_DL} µg/L；反向 1 µmol/L ≈ ${VITAMIN_A_UG_DL_PER_UMOL.toFixed(2)} µg/dL。`,
        },
        {
          title: '受炎症与 RBP 影响 · 肝脏储备充足时血清可维持正常',
          desc: '血清视黄醇主要与视黄醇结合蛋白（RBP）结合转运；感染或炎症时 RBP 下降会使血清视黄醇一过性降低，而肝脏储备充足时血清值往往可维持正常稳态。',
        },
        {
          title: '孕期过量有致畸风险 · 补充须遵医嘱',
          desc: '过量摄入预成维生素 A（视黄醇）在孕期具有致畸风险，长期超量还可引发肝毒性、骨痛等不良反应。任何补充剂剂量与疗程均须遵医嘱。',
        },
        {
          title: '参考区间因实验室与年龄而异 · 仅供参考不能替代医生判断',
          desc: '不同医院检测方法与不同年龄人群（成人常见约 20–60 µg/dL，< 20 µg/dL 提示缺乏）参考范围各异。本工具仅作单位换算与科普参考，不能替代医生诊断。',
        },
      ],
      reportTitle: 'DevToolBox 血清维生素 A（视黄醇）单位换算报告',
      reportResultPrefix: '血清维生素 A（视黄醇）换算结果',
      reportBandPrefix: '参考分级定位',
      reportBasisLine: `换算系数口径：视黄醇分子量 ≈ ${VITAMIN_A_MOLECULAR_WEIGHT} g/mol · 1 µg/dL ≈ ${VITAMIN_A_UMOL_PER_UG_DL} µmol/L · 1 µg/L ≈ ${VITAMIN_A_UMOL_PER_UG_L} µmol/L · 1 µg/dL = ${VITAMIN_A_UG_L_PER_UG_DL} µg/L`,
      reportDisclaimer:
        '免责声明：血清视黄醇受炎症与 RBP 影响，肝脏储备充足时血清水平可维持正常；孕期过量有致畸风险，补充须遵医嘱。参考区间因实验室与年龄而异，仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的维生素 A 单位。',
        empty_value: '请输入血清维生素 A 数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '血清维生素 A 数值必须大于 0。',
        value_out_of_range: `请输入有效范围：${MIN_VITAMIN_A_UG_DL}–${MAX_VITAMIN_A_UG_DL} µg/dL（${MIN_VITAMIN_A_UG_L}–${MAX_VITAMIN_A_UG_L} µg/L，${MIN_VITAMIN_A_UMOL_L}–${MAX_VITAMIN_A_UMOL_L} µmol/L）。`,
      } as Record<VitaminAErrorCode, string>,
    }
  }, [language, unit, data?.band])

  const handleUnitSwitch = (nextUnit: VitaminAUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertVitaminA(parsed, unit, nextUnit)
      setValue(formatInputForUnit(converted, nextUnit))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: VitaminAPreset) => {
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
      `  µg/dL:  ${data.ugDl.toFixed(2)} µg/dL`,
      `  µg/L:   ${data.ugL.toFixed(1)} µg/L`,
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
                {VITAMIN_A_UNIT_OPTIONS.map(opt => (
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
                htmlFor="vitamin-a-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="vitamin-a-value-input"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {VITAMIN_A_UNIT_OPTIONS.find(u => u.id === unit)?.label}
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
                      {data.ugDl.toFixed(2)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.ug_dl}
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
                      {data.ugL.toFixed(1)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.ug_l}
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
                      {data.ugDl.toFixed(2)} µg/dL ({data.ugL.toFixed(1)} µg/L ·{' '}
                      {data.umolL.toFixed(4)} µmol/L)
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

                {data.isExcessRiskRange && (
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
                      {ui.clinicalCaveatTitle}
                    </div>
                    <p className="leading-relaxed">{ui.clinicalCaveatBody}</p>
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
                    <th className="py-2 pr-3 font-medium">{ui.colUgL}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colUmolL}</th>
                    <th className="py-2 font-medium">{ui.colNote}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                  {VITAMIN_A_REFERENCE_RANGES.map(row => {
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
                          {row.ugLRange}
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
