import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  CD_ATOMIC_WEIGHT,
  CREATININE_MG_DL_PER_G_L,
  CREATININE_MMOL_PER_G_L,
  DEFAULT_URINE_CREATININE_G_L,
  MAX_URINE_CADMIUM_NMOL_L,
  MAX_URINE_CADMIUM_UG_G_CR,
  MAX_URINE_CADMIUM_UG_L,
  MAX_URINE_CREATININE_G_L,
  MAX_URINE_CREATININE_MG_DL,
  MAX_URINE_CREATININE_MMOL_L,
  MIN_URINE_CADMIUM_NMOL_L,
  MIN_URINE_CADMIUM_UG_G_CR,
  MIN_URINE_CADMIUM_UG_L,
  MIN_URINE_CREATININE_G_L,
  MIN_URINE_CREATININE_MG_DL,
  MIN_URINE_CREATININE_MMOL_L,
  URINE_CADMIUM_NMOL_PER_UG_L,
  URINE_CADMIUM_NON_SMOKER_MAX_UG_G_CR,
  URINE_CADMIUM_OCCUPATIONAL_BEI_UG_G_CR,
  URINE_CADMIUM_REFERENCE_RANGES,
  URINE_CADMIUM_RENAL_WATCH_MIN_UG_G_CR,
  URINE_CADMIUM_UG_L_PER_NMOL,
  convertUrineCadmium,
  convertUrineCreatinine,
  parseAndCalculateUrineCadmium,
  type UrineCadmiumBand,
  type UrineCadmiumErrorCode,
  type UrineCadmiumUnit,
  type UrineCreatinineUnit,
} from '../../lib/urineCadmiumConverter'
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

interface UrineCadmiumPreset {
  id:
    | 'non_smoker_0_4ug_l'
    | 'boundary_1_0ug_l'
    | 'smoker_1_5ug_g_cr'
    | 'renal_2_5ug_g_cr'
    | 'bei_5_0ug_g_cr'
    | 'high_88_96nmol'
  unit: UrineCadmiumUnit
  value: string
  creatinineUnit: UrineCreatinineUnit
  creatinineValue: string
}

const PRESETS: readonly UrineCadmiumPreset[] = [
  {
    id: 'non_smoker_0_4ug_l',
    unit: 'ug_l',
    value: '0.4',
    creatinineUnit: 'g_l',
    creatinineValue: '1.00',
  },
  {
    id: 'boundary_1_0ug_l',
    unit: 'ug_l',
    value: '1.0',
    creatinineUnit: 'g_l',
    creatinineValue: '1.00',
  },
  {
    id: 'smoker_1_5ug_g_cr',
    unit: 'ug_g_cr',
    value: '1.5',
    creatinineUnit: 'g_l',
    creatinineValue: '1.20',
  },
  {
    id: 'renal_2_5ug_g_cr',
    unit: 'ug_g_cr',
    value: '2.5',
    creatinineUnit: 'mg_dl',
    creatinineValue: '100',
  },
  {
    id: 'bei_5_0ug_g_cr',
    unit: 'ug_g_cr',
    value: '5.0',
    creatinineUnit: 'g_l',
    creatinineValue: '1.00',
  },
  {
    id: 'high_88_96nmol',
    unit: 'nmol_l',
    value: '88.96',
    creatinineUnit: 'g_l',
    creatinineValue: '1.00',
  },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAND_BADGE_COLORS: Record<UrineCadmiumBand, string> = {
  non_smoker_typical:
    'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800',
  smoker_mild_elevated:
    'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800',
  renal_watch:
    'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/40 dark:text-orange-300 dark:border-orange-800',
  occupational_high_alert:
    'bg-red-100 text-red-900 border-red-300 dark:bg-red-950/60 dark:text-red-200 dark:border-red-800',
}

interface SpectrumSegment {
  band: UrineCadmiumBand
  min: number
  max: number
  startPct: number
  widthPct: number
  color: string
  title: string
}

const SPECTRUM_MAX_DISPLAY_UG_G_CR = 10

const SPECTRUM_SEGMENTS: readonly SpectrumSegment[] = [
  {
    band: 'non_smoker_typical',
    min: MIN_URINE_CADMIUM_UG_G_CR,
    max: URINE_CADMIUM_NON_SMOKER_MAX_UG_G_CR,
    startPct: 0,
    widthPct: 24,
    color: 'bg-emerald-500',
    title: '< 1.00 µg/g Cr',
  },
  {
    band: 'smoker_mild_elevated',
    min: URINE_CADMIUM_NON_SMOKER_MAX_UG_G_CR,
    max: URINE_CADMIUM_RENAL_WATCH_MIN_UG_G_CR,
    startPct: 24,
    widthPct: 24,
    color: 'bg-amber-400',
    title: '1.00 – 1.99 µg/g Cr',
  },
  {
    band: 'renal_watch',
    min: URINE_CADMIUM_RENAL_WATCH_MIN_UG_G_CR,
    max: URINE_CADMIUM_OCCUPATIONAL_BEI_UG_G_CR,
    startPct: 48,
    widthPct: 28,
    color: 'bg-orange-500',
    title: '2.00 – 4.99 µg/g Cr',
  },
  {
    band: 'occupational_high_alert',
    min: URINE_CADMIUM_OCCUPATIONAL_BEI_UG_G_CR,
    max: SPECTRUM_MAX_DISPLAY_UG_G_CR,
    startPct: 76,
    widthPct: 24,
    color: 'bg-red-600',
    title: '≥ 5.00 µg/g Cr',
  },
] as const

const SPECTRUM_TICKS: readonly { pct: number; label: string }[] = [
  { pct: 0, label: '0.05' },
  { pct: 24, label: '1.0' },
  { pct: 48, label: '2.0' },
  { pct: 76, label: '5.0' },
  { pct: 100, label: '10+' },
]

function computeGaugePct(ugGCr: number): number {
  for (const seg of SPECTRUM_SEGMENTS) {
    if (ugGCr < seg.max - 1e-9 || seg.band === 'occupational_high_alert') {
      const span = seg.max - seg.min
      const ratio =
        span > 0 ? Math.max(0, Math.min(1, (ugGCr - seg.min) / span)) : 0
      const pct = seg.startPct + ratio * seg.widthPct
      return Math.max(1, Math.min(99, pct))
    }
  }
  return 99
}

const CREATININE_UNIT_OPTIONS: readonly {
  id: UrineCreatinineUnit
  label: string
}[] = [
  { id: 'g_l', label: 'g/L' },
  { id: 'mg_dl', label: 'mg/dL' },
  { id: 'mmol_l', label: 'mmol/L' },
]

function formatInputForUnit(val: number, unit: UrineCadmiumUnit): string {
  if (unit === 'nmol_l') return val.toFixed(2)
  return val.toFixed(2)
}

function formatCreatinineForUnit(
  val: number,
  unit: UrineCreatinineUnit
): string {
  if (unit === 'mg_dl') return val.toFixed(0)
  return val.toFixed(2)
}

export default function UrineCadmiumConverter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<UrineCadmiumUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)
  const [creatinineUnit, setCreatinineUnit] = useState<UrineCreatinineUnit>(
    DEFAULT_PRESET.creatinineUnit
  )
  const [creatinineValue, setCreatinineValue] = useState<string>(
    DEFAULT_PRESET.creatinineValue
  )

  const result = useMemo(
    () =>
      parseAndCalculateUrineCadmium({
        value,
        unit,
        creatinineValue,
        creatinineUnit,
      }),
    [value, unit, creatinineValue, creatinineUnit]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const error = !result.ok && 'error' in result ? result.error : null

  const unitOptions = useMemo(
    (): readonly { id: UrineCadmiumUnit; label: string }[] => [
      { id: 'ug_l', label: 'µg/L' },
      {
        id: 'ug_g_cr',
        label:
          language === 'en-US'
            ? 'µg/g Cr'
            : language === 'ja-JP'
              ? 'µg/g Cr (肌酐)'
              : 'µg/g 肌酐',
      },
      { id: 'nmol_l', label: 'nmol/L' },
    ],
    [language]
  )

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle:
          'For Reference Only · Cannot Replace Medical Judgment · Never Self-Chelate',
        disclaimerBody:
          'Reference intervals vary by laboratory, assay, smoking status, and population. Urinary cadmium primarily reflects long-term kidney accumulation (while blood cadmium reflects recent exposure) and mainly harms the kidneys and bones. Elevated results require investigating smoking, occupational, and dietary/food exposure, assessing creatinine correction and kidney function with a physician—do NOT self-administer chelation therapy.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          non_smoker_0_4ug_l: '0.4 µg/L (Non-Smoker)',
          boundary_1_0ug_l: '1.0 µg/L (8.90 nmol/L)',
          smoker_1_5ug_g_cr: '1.5 µg/g Cr (Smoker Ref)',
          renal_2_5ug_g_cr: '2.5 µg/g Cr (Renal Watch)',
          bei_5_0ug_g_cr: '5.0 µg/g Cr (Occupational BEI)',
          high_88_96nmol: '88.96 nmol/L (10 µg/L)',
        } as Record<UrineCadmiumPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle:
          'Urinary Cadmium (Cd) Converter (µg/L ↔ µg/g Cr ↔ nmol/L)',
        unitLabel: 'Urinary Cadmium Input Unit',
        inputLabel: 'Urinary Cadmium (Cd) Measured Value',
        inputHint:
          unit === 'nmol_l'
            ? `Valid range: ${MIN_URINE_CADMIUM_NMOL_L}–${MAX_URINE_CADMIUM_NMOL_L} nmol/L · 1 nmol/L = ${URINE_CADMIUM_UG_L_PER_NMOL} µg/L`
            : unit === 'ug_g_cr'
              ? `µg/g Cr = µg/L ÷ urine creatinine (g/L) · Default ref 1.00 g/L Cr (adjust below)`
              : `Valid range: ${MIN_URINE_CADMIUM_UG_L}–${MAX_URINE_CADMIUM_UG_L} µg/L · 1 µg/L ≈ ${URINE_CADMIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L (exact 1000/${CD_ATOMIC_WEIGHT})`,
        creatinineLabel:
          'Urine Creatinine (for µg/L ↔ µg/g Cr correction · Default 1.00 g/L)',
        creatinineHint:
          creatinineUnit === 'mg_dl'
            ? `Valid: ${MIN_URINE_CREATININE_MG_DL}–${MAX_URINE_CREATININE_MG_DL} mg/dL · 100 mg/dL = 1.00 g/L`
            : creatinineUnit === 'mmol_l'
              ? `Valid: ${MIN_URINE_CREATININE_MMOL_L}–${MAX_URINE_CREATININE_MMOL_L} mmol/L · 8.84 mmol/L = 1.00 g/L`
              : `Valid: ${MIN_URINE_CREATININE_G_L}–${MAX_URINE_CREATININE_G_L} g/L · WHO recommends 0.30–3.00 g/L for spot urine correction`,
        hydrationWarning:
          'Urine creatinine is outside typical WHO spot-urine bounds (0.30–3.00 g/L). Very dilute or overly concentrated samples can skew creatinine-corrected µg/g Cr—repeat testing or 24-hour urine may be needed.',
        resultsTitle: 'Converted Values & Reference Tier',
        ugGCrCardLabel: 'µg/g Creatinine',
        factorLabels: {
          ug_l: `nmol/L × ${URINE_CADMIUM_UG_L_PER_NMOL}`,
          ug_g_cr: data
            ? `@ ${data.creatinineGL.toFixed(2)} g/L Cr`
            : `@ ${DEFAULT_URINE_CREATININE_G_L.toFixed(2)} g/L Cr`,
          nmol_l: `1 µg/L ≈ ${URINE_CADMIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
        },
        spectrumTitle: 'Urinary Cadmium Reference Scale (µg/g Cr, piecewise)',
        criticalWarningTitle:
          'Elevated Urinary Cadmium — Check Smoking/Occupational/Food Exposure & Kidney/Bone Health (Never Self-Chelate)',
        criticalWarningBody:
          'Urinary cadmium ≥ 2.00 µg/g Cr (and especially ≥ 5.00 µg/g Cr, reaching common occupational biological limits) warrants reviewing smoking, workplace dust/fumes, and dietary sources (e.g., rice, shellfish, organ meats), evaluating renal tubular markers (β2-microglobulin/NAG), eGFR/serum creatinine, and bone health with a doctor. NEVER attempt self-chelation.',
        clinicalNoteTitle:
          'Urine Cd (Long-Term Kidney Accumulation) vs. Blood Cd (Recent Exposure) · Smoking & Creatinine',
        clinicalNoteBody:
          'Urinary cadmium reflects long-term cumulative body and renal cortex burden (biological half-life > 10 years), whereas blood cadmium primarily reflects recent exposure. Smokers have markedly higher levels due to tobacco cadmium. Spot urine concentrations vary with hydration, so interpretation requires creatinine correction (µg/g Cr) and renal function assessment. Reference intervals vary by lab and population; cannot replace medical judgment.',
        bands: {
          non_smoker_typical: 'Non-Smoker Typical (< 1.00 µg/g Cr)',
          smoker_mild_elevated: 'Mild / Smoker Range (1.00–1.99 µg/g Cr)',
          renal_watch: 'Renal Burden Watch (2.00–4.99 µg/g Cr)',
          occupational_high_alert: 'Occupational BEI / Alert (≥ 5.00 µg/g Cr)',
        } as Record<UrineCadmiumBand, string>,
        refSectionTitle:
          'Urinary Cadmium Reference Prompts & Table (Varies by Lab & Population)',
        refSectionSubtitle:
          'Unexposed non-smokers generally have urinary cadmium < ~1.0 µg/g Cr (< ~1.0 µg/L at 1 g/L Cr, < 8.90 nmol/L), while smokers are noticeably higher. Occupational biological exposure limits (e.g., ACGIH BEI 5 µg/g Cr) use a different threshold from general population screening. Reference intervals vary by lab and population and cannot replace medical judgment.',
        tableTitle: 'Urinary Cadmium (Cd) Reference Tier Table (at 1.00 g/L Cr)',
        colCategory: 'Reference Tier',
        colUgGCr: 'µg/g Cr',
        colUgL: 'µg/L (at 1 g/L Cr)',
        colNmol: 'nmol/L (at 1 g/L Cr)',
        colNote: 'Clinical & Exposure Context (Reference Only)',
        rowLabels: {
          non_smoker_typical: 'Non-Smoker Typical',
          smoker_mild_elevated: 'Mild / Smoker Range',
          renal_watch: 'Renal Burden Watch',
          occupational_high_alert: 'Occupational Limit / Alert',
        } as Record<UrineCadmiumBand, string>,
        rowNotes: {
          non_smoker_typical:
            'Commonly observed in unexposed non-smoking adults (< ~1.0 µg/g Cr; many non-smokers fall around 0.2–0.6 µg/g Cr). Low concern without exposure history.',
          smoker_mild_elevated:
            'Mild elevation (1.00–1.99 µg/g Cr), frequently seen in current/former smokers or higher dietary intake. Reducing tobacco smoke and dietary exposure helps curb accumulation.',
          renal_watch:
            'Renal tubular burden watch tier (2.00–4.99 µg/g Cr). Below typical 5 µg/g Cr occupational limit, yet chronic renal tubular stress may emerge; check exposure sources, creatinine correction, and kidney function.',
          occupational_high_alert:
            'Reaches or exceeds common occupational biological exposure limit (e.g., 5 µg/g Cr). Cadmium mainly injures kidneys and bones—investigate smoking/occupational/food sources and see a doctor promptly. Never self-chelate.',
        } as Record<UrineCadmiumBand, string>,
        formulaSectionTitle: 'Conversion Basis & Key Clinical Caveats',
        caveats: [
          {
            title: 'Atomic-Weight & Creatinine Basis (Cd ≈ 112.41 g/mol)',
            desc: `Based on cadmium atomic weight (${CD_ATOMIC_WEIGHT} g/mol): 1 µg/L = 1000/${CD_ATOMIC_WEIGHT} ≈ ${URINE_CADMIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L (exact ≈ 8.8960 nmol/L); 1 nmol/L = ${URINE_CADMIUM_UG_L_PER_NMOL} µg/L. Creatinine-corrected µg/g Cr = (µg/L) ÷ urinary creatinine (g/L); default 1.00 g/L.`,
          },
          {
            title: 'Urine Cd Reflects Long-Term Kidney Accumulation; Blood Cd Recent',
            desc: 'Urinary cadmium reflects long-term renal cortex accumulation (biological half-life 10–30 years), while blood cadmium reflects recent months of exposure. Smokers consistently show noticeably higher urinary Cd than non-smokers.',
          },
          {
            title: 'Mainly Harms Kidneys & Bones · Combine Creatinine & Renal Evaluation',
            desc: 'Chronic cadmium toxicity primarily targets proximal renal tubules (β2-microglobulinuria, proteinuria) and bone mineralization (osteomalacia/osteoporosis). Always interpret alongside urine creatinine correction and kidney function tests (eGFR, serum creatinine).',
          },
          {
            title: 'Check Smoking/Work/Food Sources, See a Doctor & Never Self-Chelate',
            desc: 'If elevated, investigate smoking, occupational exposure (batteries, electroplating, welding, smelting, pigments), and food sources (contaminated rice, shellfish, offal), and consult a physician—do NOT self-chelate. Reference intervals vary by lab and population; cannot replace medical judgment.',
          },
        ],
        reportTitle: 'DevToolBox Urinary Cadmium Conversion Report',
        reportResultPrefix: 'Converted Urinary Cadmium (Cd)',
        reportCreatinineLine: 'Urine Creatinine Correction Basis',
        reportBandPrefix: 'Common Reference Tier',
        reportBasisLine: `Conversion Basis: Cd = ${CD_ATOMIC_WEIGHT} g/mol, 1 µg/L ≈ 8.90 nmol/L (exact 1000/${CD_ATOMIC_WEIGHT}); µg/g Cr = µg/L ÷ Cr(g/L)`,
        reportDisclaimer:
          'Disclaimer: Reference intervals vary by lab and population. Urinary cadmium mainly reflects long-term kidney accumulation (blood Cd reflects recent exposure), is higher in smokers, and mainly harms kidneys and bones. If elevated, check smoking/occupational/food exposure, combine creatinine correction & renal evaluation, and see a doctor—never self-chelate. For reference only; cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported urinary cadmium unit.',
          invalid_creatinine_unit: 'Unsupported urine creatinine unit.',
          empty_value: 'Please enter a urinary cadmium value.',
          invalid_value: 'Please enter a valid numeric urinary cadmium value.',
          non_positive_value: 'Urinary cadmium value must be greater than 0.',
          value_out_of_range: `Equivalent urinary cadmium concentration must be within ${MIN_URINE_CADMIUM_UG_L}–${MAX_URINE_CADMIUM_UG_L} µg/L (${MIN_URINE_CADMIUM_NMOL_L}–${MAX_URINE_CADMIUM_NMOL_L} nmol/L).`,
          empty_creatinine: 'Please enter a urine creatinine value.',
          invalid_creatinine: 'Please enter a valid numeric urine creatinine value.',
          non_positive_creatinine: 'Urine creatinine must be greater than 0.',
          creatinine_out_of_range: `Urine creatinine must be between ${MIN_URINE_CREATININE_G_L}–${MAX_URINE_CREATININE_G_L} g/L (${MIN_URINE_CREATININE_MG_DL}–${MAX_URINE_CREATININE_MG_DL} mg/dL, ${MIN_URINE_CREATININE_MMOL_L}–${MAX_URINE_CREATININE_MMOL_L} mmol/L).`,
        } as Record<UrineCadmiumErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の判断に代わるものではありません・自己キレート厳禁',
        disclaimerBody:
          '基準範囲は検査機関・測定法・喫煙歴・集団により異なります。尿中カドミウムは主に腎臓への長期蓄積（血中カドミウムは直近曝露）を反映し、主に腎臓と骨を障害します。上昇時は喫煙・職業・食品曝露を調査し、クレアチニン補正と腎機能評価を併せて医師を受診してください。自己判断での排泄・キレート治療は厳禁です。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          non_smoker_0_4ug_l: '0.4 µg/L（非喫煙目安）',
          boundary_1_0ug_l: '1.0 µg/L（8.90 nmol/L）',
          smoker_1_5ug_g_cr: '1.5 µg/g Cr（喫煙者目安）',
          renal_2_5ug_g_cr: '2.5 µg/g Cr（腎負荷注意）',
          bei_5_0ug_g_cr: '5.0 µg/g Cr（職業基準目安）',
          high_88_96nmol: '88.96 nmol/L（10 µg/L）',
        } as Record<UrineCadmiumPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle:
          '尿中カドミウム（Cd）単位換算（µg/L ↔ µg/g Cr ↔ nmol/L）',
        unitLabel: '尿中カドミウム 入力単位',
        inputLabel: '尿中カドミウム（Cd）実測値',
        inputHint:
          unit === 'nmol_l'
            ? `有効範囲（濃度換算）: ${MIN_URINE_CADMIUM_NMOL_L}–${MAX_URINE_CADMIUM_NMOL_L} nmol/L · 1 nmol/L = ${URINE_CADMIUM_UG_L_PER_NMOL} µg/L`
            : unit === 'ug_g_cr'
              ? `µg/g Cr = µg/L ÷ 尿クレアチニン(g/L) · 初期値 1.00 g/L Cr 基準（下で変更可）`
              : `有効範囲: ${MIN_URINE_CADMIUM_UG_L}–${MAX_URINE_CADMIUM_UG_L} µg/L · 1 µg/L ≈ ${URINE_CADMIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L（厳密値 1000/${CD_ATOMIC_WEIGHT}）`,
        creatinineLabel:
          '尿クレアチニン濃度（µg/L ↔ µg/g Cr 換算用・初期値 1.00 g/L）',
        creatinineHint:
          creatinineUnit === 'mg_dl'
            ? `有効範囲: ${MIN_URINE_CREATININE_MG_DL}–${MAX_URINE_CREATININE_MG_DL} mg/dL · 100 mg/dL = 1.00 g/L`
            : creatinineUnit === 'mmol_l'
              ? `有効範囲: ${MIN_URINE_CREATININE_MMOL_L}–${MAX_URINE_CREATININE_MMOL_L} mmol/L · 8.84 mmol/L = 1.00 g/L`
              : `有効範囲: ${MIN_URINE_CREATININE_G_L}–${MAX_URINE_CREATININE_G_L} g/L · WHO 推奨随時尿補正域 0.30–3.00 g/L`,
        hydrationWarning:
          '尿クレアチニン値が WHO 随時尿補正の推奨範囲（0.30–3.00 g/L）外です。極端な希釈・濃縮尿では µg/g Cr 補正値が歪むため、再検や蓄尿検査が検討されます。',
        resultsTitle: '換算結果と一般参考区分',
        ugGCrCardLabel: 'µg/g Cr（クレアチニン補正）',
        factorLabels: {
          ug_l: `nmol/L × ${URINE_CADMIUM_UG_L_PER_NMOL}`,
          ug_g_cr: data
            ? `${data.creatinineGL.toFixed(2)} g/L Cr 基準`
            : `${DEFAULT_URINE_CREATININE_G_L.toFixed(2)} g/L Cr 基準`,
          nmol_l: `1 µg/L ≈ ${URINE_CADMIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
        },
        spectrumTitle: '尿中カドミウム 参考スケール (µg/g Cr・区間分割)',
        criticalWarningTitle:
          '尿中カドミウム上昇注意 — 喫煙/職業/食品曝露の調査と腎・骨評価・受診（自己キレート厳禁）',
        criticalWarningBody:
          '尿中カドミウムが 2.00 µg/g Cr 以上（特に 5.00 µg/g Cr 以上の職業生物学的限界目安到達域）の場合、喫煙・職業（電池・めっき・溶接・精錬等）・食品（米・貝類・内臓等）の曝露源を調査し、尿細管機能（β2-ミクログロブリン/NAG）、腎機能（eGFR/血清 Cr）、骨代謝の評価を含め医師を受診してください。自己判断の排泄治療は厳禁です。',
        clinicalNoteTitle:
          '尿中 Cd（腎長期蓄積）と血中 Cd（直近曝露）の違い · 喫煙影響とクレアチニン補正',
        clinicalNoteBody:
          '尿中カドミウムは腎皮質への長期蓄積（生物学的半減期 10 年超）をより反映し、血中カドミウムは直近数か月の曝露を反映します。喫煙者はタバコ由来により有意に高値となります。随時尿は尿量で変動するため、クレアチニン補正と腎機能評価の併用が重要です。基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません。',
        bands: {
          non_smoker_typical: '非喫煙一般目安（< 1.00 µg/g Cr）',
          smoker_mild_elevated: '軽度上昇・喫煙者目安域（1.00–1.99 µg/g Cr）',
          renal_watch: '腎負荷注意域（2.00–4.99 µg/g Cr）',
          occupational_high_alert: '職業基準目安・警戒域（≥ 5.00 µg/g Cr）',
        } as Record<UrineCadmiumBand, string>,
        refSectionTitle:
          '尿中カドミウムの参考区分と対照表（検査機関・集団により異なる）',
        refSectionSubtitle:
          '非曝露の非喫煙成人では約 1.0 µg/g Cr（1 g/L Cr 換算で約 1.0 µg/L / 8.90 nmol/L）未満が多くみられ、喫煙者は有意に高くなります。職業曝露の生物学的限界（例：ACGIH BEI 5 µg/g Cr）は一般スクリーニングとは別口径です。基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません。',
        tableTitle: '尿中カドミウム（Cd）参考区分対照表（1.00 g/L Cr 基準例）',
        colCategory: '参考区分',
        colUgGCr: 'µg/g Cr',
        colUgL: 'µg/L (1 g/L Cr)',
        colNmol: 'nmol/L (1 g/L Cr)',
        colNote: '臨床・曝露確認のポイント（参考用）',
        rowLabels: {
          non_smoker_typical: '非喫煙一般目安',
          smoker_mild_elevated: '軽度・喫煙目安域',
          renal_watch: '腎負荷注意域',
          occupational_high_alert: '職業限度・警戒域',
        } as Record<UrineCadmiumBand, string>,
        rowNotes: {
          non_smoker_typical:
            '非曝露・非喫煙成人で多くみられる範囲（約 1.0 µg/g Cr 未満、多くは 0.2–0.6 µg/g Cr 程度）。特記すべき曝露歴がなければ通常低リスクです。',
          smoker_mild_elevated:
            '軽度上昇域（1.00–1.99 µg/g Cr）。喫煙者や食事性摂取が多い場合によくみられます。禁煙と食品・環境曝露の低減が望まれます。',
          renal_watch:
            '腎負荷注意域（2.00–4.99 µg/g Cr）。代表的な職業基準（5 µg/g Cr）未満ですが、近位尿細管への負荷が問題になり得る水準です。曝露源調査と腎機能評価を推奨します。',
          occupational_high_alert:
            '代表的な職業生物学的限界（例：5 µg/g Cr）以上に相当します。カドミウムは主に腎臓と骨を障害するため、喫煙・職業・食品曝露を精査し速やかに受診してください。自己キレート厳禁です。',
        } as Record<UrineCadmiumBand, string>,
        formulaSectionTitle: '換算係数口径と臨床上の注意点',
        caveats: [
          {
            title: 'カドミウム原子量（Cd ≈ 112.41 g/mol）とクレアチニン換算口径',
            desc: `原子量 ${CD_ATOMIC_WEIGHT} g/mol より、1 µg/L = 1000/${CD_ATOMIC_WEIGHT} ≈ ${URINE_CADMIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L（厳密値 ≈ 8.8960）、1 nmol/L = ${URINE_CADMIUM_UG_L_PER_NMOL} µg/L。クレアチニン補正値 µg/g Cr = (µg/L) ÷ 尿クレアチニン(g/L)（初期値 1.00 g/L）。`,
          },
          {
            title: '尿中 Cd は長期腎蓄積・血中 Cd は直近曝露を反映・喫煙で高値',
            desc: '尿中カドミウムは腎皮質への長期蓄積（半減期 10–30 年）を、血中カドミウムは直近数か月の曝露をより反映します。喫煙者は非喫煙者より明らかに高い値を示します。',
          },
          {
            title: '主に腎臓と骨を障害 · クレアチニン補正と腎機能評価を併用',
            desc: '長期曝露では近位尿細管障害（β2-ミクログロブリン上昇など）や骨軟化・骨粗鬆症リスクが高まります。必ず尿クレアチニン補正と腎機能検査（eGFR・血清 Cr 等）を併せて評価します。',
          },
          {
            title: '喫煙/職業/食品曝露を確認し受診・自己排泄厳禁・機関差あり',
            desc: '高値時は喫煙・職場（電池・めっき・溶接・精錬・顔料）・食品（米・貝類・内臓）を確認して受診し、自己キレートは避けてください。基準範囲は検査機関・集団により異なり医師の判断に代わるものではありません。',
          },
        ],
        reportTitle: 'DevToolBox 尿中カドミウム単位換算レポート',
        reportResultPrefix: '換算結果（尿中カドミウム Cd）',
        reportCreatinineLine: '尿クレアチニン補正口径',
        reportBandPrefix: '一般参考区分',
        reportBasisLine: `換算係数口径: Cd = ${CD_ATOMIC_WEIGHT} g/mol、1 µg/L ≈ 8.90 nmol/L（厳密値 1000/${CD_ATOMIC_WEIGHT}）；µg/g Cr = µg/L ÷ Cr(g/L)`,
        reportDisclaimer:
          '免責事項: 基準範囲は検査機関・集団により異なります。尿中カドミウムは主に腎臓長期蓄積を反映（血中は直近曝露）し喫煙者で高く、主に腎臓と骨を障害します。上昇時は喫煙/職業/食品曝露を確認しクレアチニン補正と腎機能評価を併せて受診し、自己キレートは行わないでください。参考用であり医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応の尿中カドミウム単位です。',
          invalid_creatinine_unit: '未対応の尿クレアチニン単位です。',
          empty_value: '尿中カドミウムの値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `換算後の尿中カドミウム濃度は ${MIN_URINE_CADMIUM_UG_L}–${MAX_URINE_CADMIUM_UG_L} µg/L（${MIN_URINE_CADMIUM_NMOL_L}–${MAX_URINE_CADMIUM_NMOL_L} nmol/L）の範囲で入力してください。`,
          empty_creatinine: '尿クレアチニン値を入力してください。',
          invalid_creatinine: '有効な尿クレアチニン数値を入力してください。',
          non_positive_creatinine: '尿クレアチニンは 0 より大きい値を入力してください。',
          creatinine_out_of_range: `尿クレアチニンは ${MIN_URINE_CREATININE_G_L}–${MAX_URINE_CREATININE_G_L} g/L（${MIN_URINE_CREATININE_MG_DL}–${MAX_URINE_CREATININE_MG_DL} mg/dL、${MIN_URINE_CREATININE_MMOL_L}–${MAX_URINE_CREATININE_MMOL_L} mmol/L）の範囲で入力してください。`,
        } as Record<UrineCadmiumErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 镉主要伤肾与骨 · 切勿自行排镉',
      disclaimerBody:
        '参考区间因实验室、检测方法、吸烟状况与人群而异。尿镉更反映肾脏长期蓄积（血镉主要反映近期暴露），吸烟者明显更高，职业接触限值口径亦不同；镉主要损伤肾小管与骨骼。若结果升高，须排查吸烟、职业与食物暴露并结合尿肌酐校正与肾功能评估及时就医，切勿自行购买或使用排镉/螯合药物。',
      presetsLabel: '快捷预设',
      presetNames: {
        non_smoker_0_4ug_l: '0.4 µg/L（非吸烟常见）',
        boundary_1_0ug_l: '1.0 µg/L（8.90 nmol/L）',
        smoker_1_5ug_g_cr: '1.5 µg/g 肌酐（吸烟常见）',
        renal_2_5ug_g_cr: '2.5 µg/g 肌酐（肾负荷关注）',
        bei_5_0ug_g_cr: '5.0 µg/g 肌酐（职业限值口径）',
        high_88_96nmol: '88.96 nmol/L（10 µg/L）',
      } as Record<UrineCadmiumPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle: '尿镉三口径双向换算（µg/L ↔ µg/g 肌酐 ↔ nmol/L）',
      unitLabel: '尿镉输入单位',
      inputLabel: '尿镉（Cd）实测值',
      inputHint:
        unit === 'nmol_l'
          ? `有效浓度范围：${MIN_URINE_CADMIUM_NMOL_L}–${MAX_URINE_CADMIUM_NMOL_L} nmol/L · 1 nmol/L = ${URINE_CADMIUM_UG_L_PER_NMOL} µg/L`
          : unit === 'ug_g_cr'
            ? `µg/g 肌酐 = µg/L ÷ 尿肌酐(g/L) · 默认按 1.00 g/L 参考肌酐口径（下方可调）`
            : `有效范围：${MIN_URINE_CADMIUM_UG_L}–${MAX_URINE_CADMIUM_UG_L} µg/L · 1 µg/L ≈ ${URINE_CADMIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L（精确值 1000/${CD_ATOMIC_WEIGHT}）`,
      creatinineLabel:
        '同期尿肌酐浓度（用于 µg/L ↔ µg/g 肌酐校正，默认 1.00 g/L 参考口径）',
      creatinineHint:
        creatinineUnit === 'mg_dl'
          ? `有效范围：${MIN_URINE_CREATININE_MG_DL}–${MAX_URINE_CREATININE_MG_DL} mg/dL · 100 mg/dL = 1.00 g/L`
          : creatinineUnit === 'mmol_l'
            ? `有效范围：${MIN_URINE_CREATININE_MMOL_L}–${MAX_URINE_CREATININE_MMOL_L} mmol/L · 8.84 mmol/L = 1.00 g/L`
            : `有效范围：${MIN_URINE_CREATININE_G_L}–${MAX_URINE_CREATININE_G_L} g/L · WHO 建议点尿肌酐校正适宜区间 0.30–3.00 g/L`,
      hydrationWarning:
        '当前尿肌酐超出 WHO 点尿校正适宜区间（0.30–3.00 g/L）：尿液过稀或过浓会放大 µg/g 肌酐校正误差，临床建议复查或改测 24 小时尿镉。',
      resultsTitle: '换算结果与常见参考区间定位',
      ugGCrCardLabel: 'µg/g 肌酐',
      factorLabels: {
        ug_l: `nmol/L × ${URINE_CADMIUM_UG_L_PER_NMOL}`,
        ug_g_cr: data
          ? `按尿肌酐 ${data.creatinineGL.toFixed(2)} g/L`
          : `按尿肌酐 ${DEFAULT_URINE_CREATININE_G_L.toFixed(2)} g/L`,
        nmol_l: `1 µg/L ≈ ${URINE_CADMIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
      },
      spectrumTitle: '尿镉参考刻度 (µg/g 肌酐·分段刻度)',
      criticalWarningTitle:
        '尿镉升高提示 — 镉主要伤肾与骨，请排查吸烟/职业/食物暴露并结合肾功能就医，切勿自行排镉',
      criticalWarningBody:
        '尿镉达到 ≥ 2.00 µg/g 肌酐（尤其 ≥ 5.00 µg/g 肌酐，达到常见职业接触生物限值口径）须高度重视：务必排查主动或被动吸烟、职业粉尘烟雾接触（电池/电镀/焊接/冶炼等）以及食物暴露（污染大米、贝类、动物内脏等），并结合尿肌酐校正与肾小管/肾功能评估（β2-微球蛋白、NAG、eGFR、血肌酐）及骨代谢检查及时就医。严禁自行排镉或滥用螯合剂。',
      clinicalNoteTitle:
        '尿镉反映肾脏长期蓄积 · 血镉反映近期暴露 · 吸烟者明显更高 · 须结合肌酐校正',
      clinicalNoteBody:
        '尿镉半衰期长达 10–30 年，更反映肾皮质长期蓄积负荷；血镉则主要反映近期数月内的暴露。烟草极易富集镉，吸烟者尿镉通常显著高于非吸烟者。单次点尿受饮水稀释浓缩影响明显，解读须结合尿肌酐校正（µg/g 肌酐）与肾功能评估。参考区间因实验室与人群而异，仅供参考，不能替代医生判断。',
      bands: {
        non_smoker_typical: '非吸烟人群常见范围（< 1.00 µg/g 肌酐）',
        smoker_mild_elevated: '轻度升高 / 吸烟常见区（1.00–1.99 µg/g 肌酐）',
        renal_watch: '肾小管负荷关注区（2.00–4.99 µg/g 肌酐）',
        occupational_high_alert: '达职业限值 / 显著升高警戒区（≥ 5.00 µg/g 肌酐）',
      } as Record<UrineCadmiumBand, string>,
      refSectionTitle:
        '尿镉常见参考提示与对照表（因实验室、吸烟史与人群而异）',
      refSectionSubtitle:
        '非吸烟一般人群尿镉多低于约 1.0 µg/g 肌酐（按 1.00 g/L 尿肌酐口径约 < 1.0 µg/L 或 < 8.90 nmol/L），吸烟者明显更高；而职业健康监护中的生物接触限值口径不同（如 ACGIH BEI 与我国职业性慢性镉中毒诊断参考口径常见 5 µg/g 肌酐）。下表以 1.00 g/L 参考尿肌酐展示换算对照，仅供参考，不能替代医生判断。',
      tableTitle: '尿镉（Cd）常见参考分层对照表（按 1.00 g/L 参考尿肌酐口径）',
      colCategory: '参考分层',
      colUgGCr: 'µg/g 肌酐',
      colUgL: 'µg/L (1 g/L 肌酐)',
      colNmol: 'nmol/L (1 g/L 肌酐)',
      colNote: '临床与暴露评估提示（仅供参考）',
      rowLabels: {
        non_smoker_typical: '非吸烟常见范围',
        smoker_mild_elevated: '轻度 / 吸烟常见区',
        renal_watch: '肾负荷关注区',
        occupational_high_alert: '职业限值 / 警戒区',
      } as Record<UrineCadmiumBand, string>,
      rowNotes: {
        non_smoker_typical:
          '未接触镉的非吸烟成人常见范围（多低于约 1.0 µg/g 肌酐，常见基线约 0.2–0.6 µg/g 肌酐）。无明显暴露史时一般风险较低。',
        smoker_mild_elevated:
          '轻度升高区间（1.00–1.99 µg/g 肌酐），常见于现吸烟者、长期二手烟或膳食镉摄入偏高人群；戒烟与减少高镉食物摄入有助于降低持续蓄积。',
        renal_watch:
          '肾小管负荷关注区间（2.00–4.99 µg/g 肌酐）。虽低于常见 5 µg/g 肌酐职业生物限值，但慢性蓄积已可能开始影响近端肾小管；建议排查暴露源并评估尿肌酐校正与肾功能。',
        occupational_high_alert:
          '达到或超过常见职业接触生物限值口径（5.00 µg/g 肌酐）。镉主要伤肾与骨，升高须全面排查吸烟、职业与食物暴露，联合肾小管/肾功能与骨代谢检查并就医，切勿自行排镉。',
      } as Record<UrineCadmiumBand, string>,
      formulaSectionTitle: '换算系数口径与临床注意事项',
      caveats: [
        {
          title: '基于镉原子量（Cd ≈ 112.41 g/mol）与尿肌酐校正口径',
          desc: `按镉原子量 ${CD_ATOMIC_WEIGHT} g/mol：1 µg/L = 1000/${CD_ATOMIC_WEIGHT} ≈ ${URINE_CADMIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L（精确 ≈ 8.8960 nmol/L），1 nmol/L = ${URINE_CADMIUM_UG_L_PER_NMOL} µg/L。µg/g 肌酐 = (µg/L) ÷ 同期尿肌酐(g/L)，未单测时默认按 1.00 g/L 参考口径计算。`,
        },
        {
          title: '尿镉反映肾脏长期蓄积 · 血镉反映近期暴露 · 吸烟者明显更高',
          desc: '尿镉半衰期长达十余年至数十年，主要反映肾脏长期蓄积；血镉则反映近数月暴露。烟草易富集土壤中的镉，吸烟者尿镉水平明显高于非吸烟者。',
        },
        {
          title: '镉主要伤肾与骨 · 评估须结合肌酐校正与肾功能',
          desc: '长期镉负荷主要损伤肾近端小管（出现 β2-微球蛋白升高、蛋白尿）并诱发骨质疏松/骨软化。解读须结合尿肌酐校正（µg/g 肌酐）与 eGFR、血肌酐、尿蛋白等肾功能指标。',
        },
        {
          title: '排查吸烟/职业/食物暴露并就医 · 切勿自行排镉 · 因机构而异',
          desc: '升高须排查吸烟、职业接触（电池、电镀、焊接、冶炼、颜料）及高镉食物（污染大米、贝类、动物内脏）并及时就医，严禁自行排镉。参考区间因实验室与人群而异，仅供参考，不能替代医生判断。',
        },
      ],
      reportTitle: 'DevToolBox 尿镉单位换算报告',
      reportResultPrefix: '尿镉换算结果（Cd）',
      reportCreatinineLine: '尿肌酐校正口径',
      reportBandPrefix: '常见参考分层定位',
      reportBasisLine: `换算系数口径：镉原子量 Cd = ${CD_ATOMIC_WEIGHT} g/mol，1 µg/L ≈ 8.90 nmol/L（精确 1000/${CD_ATOMIC_WEIGHT}）；µg/g 肌酐 = µg/L ÷ 尿肌酐(g/L)`,
      reportDisclaimer:
        '免责声明：参考区间因实验室与人群而异。尿镉更反映肾脏长期蓄积（血镉反映近期暴露），吸烟者明显更高，镉主要伤肾与骨；升高须排查吸烟/职业/食物暴露并结合肌酐校正与肾功能评估就医，切勿自行排镉。仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的尿镉单位。',
        invalid_creatinine_unit: '不支持的尿肌酐单位。',
        empty_value: '请输入尿镉数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '尿镉数值必须大于 0。',
        value_out_of_range: `折算后的尿镉浓度须在 ${MIN_URINE_CADMIUM_UG_L}–${MAX_URINE_CADMIUM_UG_L} µg/L（${MIN_URINE_CADMIUM_NMOL_L}–${MAX_URINE_CADMIUM_NMOL_L} nmol/L）范围内。`,
        empty_creatinine: '请输入尿肌酐数值。',
        invalid_creatinine: '请输入有效的尿肌酐数字格式。',
        non_positive_creatinine: '尿肌酐数值必须大于 0。',
        creatinine_out_of_range: `尿肌酐须在 ${MIN_URINE_CREATININE_G_L}–${MAX_URINE_CREATININE_G_L} g/L（${MIN_URINE_CREATININE_MG_DL}–${MAX_URINE_CREATININE_MG_DL} mg/dL，${MIN_URINE_CREATININE_MMOL_L}–${MAX_URINE_CREATININE_MMOL_L} mmol/L）范围内。`,
      } as Record<UrineCadmiumErrorCode, string>,
    }
  }, [language, unit, creatinineUnit, data])

  const getCurrentCreatinineGL = (): number => {
    const parsed = Number(creatinineValue.trim())
    if (Number.isFinite(parsed) && parsed > 0) {
      return convertUrineCreatinine(parsed, creatinineUnit, 'g_l')
    }
    return DEFAULT_URINE_CREATININE_G_L
  }

  const handleUnitSwitch = (nextUnit: UrineCadmiumUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const crGL = getCurrentCreatinineGL()
      const converted = convertUrineCadmium(parsed, unit, nextUnit, crGL)
      setValue(formatInputForUnit(converted, nextUnit))
    }
    setUnit(nextUnit)
  }

  const handleCreatinineUnitSwitch = (nextCrUnit: UrineCreatinineUnit) => {
    if (nextCrUnit === creatinineUnit) return
    const trimmed = creatinineValue.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertUrineCreatinine(parsed, creatinineUnit, nextCrUnit)
      setCreatinineValue(formatCreatinineForUnit(converted, nextCrUnit))
    }
    setCreatinineUnit(nextCrUnit)
  }

  const applyPreset = (preset: UrineCadmiumPreset) => {
    setUnit(preset.unit)
    setValue(preset.value)
    setCreatinineUnit(preset.creatinineUnit)
    setCreatinineValue(preset.creatinineValue)
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
  }

  const gaugePct = useMemo(() => {
    if (!data) return 0
    return computeGaugePct(data.rawUgGCr)
  }, [data])

  const reportText = useMemo(() => {
    if (!data) return ''
    return [
      ui.reportTitle,
      '------------------------------',
      `${ui.reportResultPrefix}:`,
      `  µg/L:     ${data.ugL.toFixed(2)} µg/L`,
      `  µg/g Cr:  ${data.ugGCr.toFixed(2)} µg/g Cr`,
      `  nmol/L:   ${data.nmolL.toFixed(2)} nmol/L`,
      `${ui.reportCreatinineLine}: ${data.creatinineGL.toFixed(2)} g/L (${(data.creatinineGL * CREATININE_MG_DL_PER_G_L).toFixed(0)} mg/dL · ${(data.creatinineGL * CREATININE_MMOL_PER_G_L).toFixed(2)} mmol/L)`,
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
                {unitOptions.map(opt => (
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

            {/* Cadmium Value Input */}
            <div className="space-y-1.5">
              <label
                htmlFor="urine-cadmium-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="urine-cadmium-value-input"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-28 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {unitOptions.find(u => u.id === unit)?.label}
                </span>
              </div>
              <p className="text-xs text-gray-400">{ui.inputHint}</p>
            </div>

            {/* Urine Creatinine Input */}
            <div className="space-y-2 pt-2 border-t border-gray-100 dark:border-gray-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="urine-cadmium-creatinine-input"
                  className="block text-xs font-medium text-gray-600 dark:text-gray-400"
                >
                  {ui.creatinineLabel}
                </label>
                <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                  {CREATININE_UNIT_OPTIONS.map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleCreatinineUnitSwitch(opt.id)}
                      className={`px-2 py-0.5 text-[11px] font-mono transition-colors ${
                        creatinineUnit === opt.id
                          ? 'bg-brand-500 text-white'
                          : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="relative">
                <input
                  id="urine-cadmium-creatinine-input"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={creatinineValue}
                  onChange={e => setCreatinineValue(e.target.value)}
                  className="input-field pr-20 font-mono text-base"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {
                    CREATININE_UNIT_OPTIONS.find(u => u.id === creatinineUnit)
                      ?.label
                  }
                </span>
              </div>
              <p className="text-xs text-gray-400">{ui.creatinineHint}</p>
            </div>

            {data &&
              (data.isCreatinineDilute || data.isCreatinineConcentrated) && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-200">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                  <span>{ui.hydrationWarning}</span>
                </div>
              )}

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
                      {data.ugL.toFixed(2)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.ug_l}
                    </div>
                  </div>

                  <div
                    className={`rounded-xl border p-3.5 ${
                      unit === 'ug_g_cr'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      {ui.ugGCrCardLabel}
                    </div>
                    <div className="mt-1 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.ugGCr.toFixed(2)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.ug_g_cr}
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
                      {data.ugGCr.toFixed(2)} µg/g Cr ({data.ugL.toFixed(2)} µg/L ·{' '}
                      {data.nmolL.toFixed(2)} nmol/L)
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
                {data.isRenalWatchOrAbove && (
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
                    <div className="font-semibold">{ui.clinicalNoteTitle}</div>
                    <p className="leading-relaxed">{ui.clinicalNoteBody}</p>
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
                    <th className="py-2 pr-3 font-medium">{ui.colUgGCr}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colUgL}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colNmol}</th>
                    <th className="py-2 font-medium">{ui.colNote}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                  {URINE_CADMIUM_REFERENCE_RANGES.map(row => {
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
                          {row.ugGCrRange}
                        </td>
                        <td className="py-2.5 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                          {row.ugLAt1gCrRange}
                        </td>
                        <td className="py-2.5 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                          {row.nmolLAt1gCrRange}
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
