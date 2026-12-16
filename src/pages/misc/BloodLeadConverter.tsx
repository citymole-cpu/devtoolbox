import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  BLOOD_LEAD_CHILD_REF_UG_DL,
  BLOOD_LEAD_CRITICAL_MIN_UG_DL,
  BLOOD_LEAD_HIGH_MIN_UG_DL,
  BLOOD_LEAD_MODERATE_MIN_UG_DL,
  BLOOD_LEAD_REFERENCE_RANGES,
  BLOOD_LEAD_UG_DL_PER_UG_L,
  BLOOD_LEAD_UG_DL_PER_UMOL,
  BLOOD_LEAD_UG_L_PER_UG_DL,
  BLOOD_LEAD_UMOL_PER_UG_DL,
  BLOOD_LEAD_UMOL_PER_UG_L,
  MAX_BLOOD_LEAD_UG_DL,
  MAX_BLOOD_LEAD_UG_L,
  MAX_BLOOD_LEAD_UMOL_L,
  MIN_BLOOD_LEAD_UG_DL,
  MIN_BLOOD_LEAD_UG_L,
  MIN_BLOOD_LEAD_UMOL_L,
  PB_ATOMIC_WEIGHT,
  convertBloodLead,
  parseAndCalculateBloodLead,
  type BloodLeadBand,
  type BloodLeadErrorCode,
  type BloodLeadUnit,
} from '../../lib/bloodLeadConverter'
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

interface BloodLeadPreset {
  id:
    | 'low_2_0ug_dl'
    | 'child_ref_3_5ug_dl'
    | 'mild_50ug_l'
    | 'moderate_15ug_dl'
    | 'high_1_2umol'
    | 'critical_45ug_dl'
  unit: BloodLeadUnit
  value: string
}

const PRESETS: readonly BloodLeadPreset[] = [
  { id: 'low_2_0ug_dl', unit: 'ug_dl', value: '2.0' },
  { id: 'child_ref_3_5ug_dl', unit: 'ug_dl', value: '3.5' },
  { id: 'mild_50ug_l', unit: 'ug_l', value: '50' },
  { id: 'moderate_15ug_dl', unit: 'ug_dl', value: '15' },
  { id: 'high_1_2umol', unit: 'umol_l', value: '1.2' },
  { id: 'critical_45ug_dl', unit: 'ug_dl', value: '45' },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAND_BADGE_COLORS: Record<BloodLeadBand, string> = {
  below_child_ref:
    'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800',
  mild_elevated:
    'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800',
  moderate_elevated:
    'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/40 dark:text-orange-300 dark:border-orange-800',
  high: 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900/40 dark:text-rose-300 dark:border-rose-800',
  critical:
    'bg-red-100 text-red-900 border-red-300 dark:bg-red-950/60 dark:text-red-200 dark:border-red-800',
}

interface SpectrumSegment {
  band: BloodLeadBand
  min: number
  max: number
  startPct: number
  widthPct: number
  color: string
  title: string
}

const SPECTRUM_MAX_DISPLAY_UG_DL = 60

const SPECTRUM_SEGMENTS: readonly SpectrumSegment[] = [
  {
    band: 'below_child_ref',
    min: MIN_BLOOD_LEAD_UG_DL,
    max: BLOOD_LEAD_CHILD_REF_UG_DL,
    startPct: 0,
    widthPct: 20,
    color: 'bg-emerald-500',
    title: '< 3.50 µg/dL',
  },
  {
    band: 'mild_elevated',
    min: BLOOD_LEAD_CHILD_REF_UG_DL,
    max: BLOOD_LEAD_MODERATE_MIN_UG_DL,
    startPct: 20,
    widthPct: 22,
    color: 'bg-amber-400',
    title: '3.50 – 9.99 µg/dL',
  },
  {
    band: 'moderate_elevated',
    min: BLOOD_LEAD_MODERATE_MIN_UG_DL,
    max: BLOOD_LEAD_HIGH_MIN_UG_DL,
    startPct: 42,
    widthPct: 20,
    color: 'bg-orange-500',
    title: '10.00 – 19.99 µg/dL',
  },
  {
    band: 'high',
    min: BLOOD_LEAD_HIGH_MIN_UG_DL,
    max: BLOOD_LEAD_CRITICAL_MIN_UG_DL,
    startPct: 62,
    widthPct: 22,
    color: 'bg-rose-500',
    title: '20.00 – 44.99 µg/dL',
  },
  {
    band: 'critical',
    min: BLOOD_LEAD_CRITICAL_MIN_UG_DL,
    max: SPECTRUM_MAX_DISPLAY_UG_DL,
    startPct: 84,
    widthPct: 16,
    color: 'bg-red-700',
    title: '≥ 45.00 µg/dL',
  },
] as const

const SPECTRUM_TICKS: readonly { pct: number; label: string }[] = [
  { pct: 0, label: '0.1' },
  { pct: 20, label: '3.5' },
  { pct: 42, label: '10' },
  { pct: 62, label: '20' },
  { pct: 84, label: '45' },
  { pct: 100, label: '60+' },
]

function computeGaugePct(ugDl: number): number {
  for (const seg of SPECTRUM_SEGMENTS) {
    if (ugDl < seg.max - 1e-9 || seg.band === 'critical') {
      const span = seg.max - seg.min
      const ratio =
        span > 0 ? Math.max(0, Math.min(1, (ugDl - seg.min) / span)) : 0
      const pct = seg.startPct + ratio * seg.widthPct
      return Math.max(1, Math.min(99, pct))
    }
  }
  return 99
}

const BLOOD_LEAD_UNIT_OPTIONS: readonly { id: BloodLeadUnit; label: string }[] =
  [
    { id: 'ug_dl', label: 'µg/dL' },
    { id: 'ug_l', label: 'µg/L' },
    { id: 'umol_l', label: 'µmol/L' },
  ]

function formatInputForUnit(val: number, unit: BloodLeadUnit): string {
  if (unit === 'ug_dl') return val.toFixed(2)
  if (unit === 'ug_l') return val.toFixed(1)
  return val.toFixed(4)
}

export default function BloodLeadConverter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<BloodLeadUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculateBloodLead({ value, unit }),
    [value, unit]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const error = !result.ok && 'error' in result ? result.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle:
          'For Reference Only · Cannot Replace Medical Judgment · No Safe Lead Threshold · Never Self-Chelate',
        disclaimerBody:
          'There is no known safe blood lead level, and reference thresholds vary by laboratory and population (e.g., CDC pediatric blood lead reference value ~3.5 µg/dL vs. higher adult occupational exposure limits). Whole blood lead mainly reflects recent exposure (while bone lead reflects long-term accumulation). Children and pregnant individuals are especially vulnerable. If levels are elevated, identify and eliminate the exposure source and consult a physician—do NOT attempt unsupervised chelation therapy.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          low_2_0ug_dl: '2.0 µg/dL (< 3.5)',
          child_ref_3_5ug_dl: '3.5 µg/dL (Child BLRV)',
          mild_50ug_l: '50 µg/L (5.0 µg/dL)',
          moderate_15ug_dl: '15 µg/dL (Moderate)',
          high_1_2umol: '1.2 µmol/L (24.86 µg/dL)',
          critical_45ug_dl: '45 µg/dL (Critical)',
        } as Record<BloodLeadPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle: 'Whole Blood Lead Converter (µg/dL ↔ µg/L ↔ µmol/L)',
        unitLabel: 'Whole Blood Lead Input Unit',
        inputLabel: 'Whole Blood Lead (Pb) Value',
        inputHint:
          unit === 'ug_dl'
            ? `Valid range: ${MIN_BLOOD_LEAD_UG_DL}–${MAX_BLOOD_LEAD_UG_DL} µg/dL · 1 µg/dL = ${BLOOD_LEAD_UG_L_PER_UG_DL} µg/L ≈ ${BLOOD_LEAD_UMOL_PER_UG_DL.toFixed(4)} µmol/L`
            : unit === 'ug_l'
              ? `Valid range: ${MIN_BLOOD_LEAD_UG_L}–${MAX_BLOOD_LEAD_UG_L} µg/L · 1 µg/L = ${BLOOD_LEAD_UG_DL_PER_UG_L} µg/dL ≈ ${BLOOD_LEAD_UMOL_PER_UG_L.toFixed(5)} µmol/L`
              : `Valid range: ${MIN_BLOOD_LEAD_UMOL_L}–${MAX_BLOOD_LEAD_UMOL_L.toFixed(3)} µmol/L · 1 µmol/L = ${BLOOD_LEAD_UG_DL_PER_UMOL} µg/dL = ${PB_ATOMIC_WEIGHT} µg/L`,
        resultsTitle: 'Converted Values & Common Reference Tier',
        factorLabels: {
          ug_dl: `µmol/L × ${BLOOD_LEAD_UG_DL_PER_UMOL}`,
          ug_l: `µg/dL × ${BLOOD_LEAD_UG_L_PER_UG_DL}`,
          umol_l: `1 µg/dL ≈ ${BLOOD_LEAD_UMOL_PER_UG_DL.toFixed(4)} µmol/L`,
        },
        spectrumTitle: 'Blood Lead Reference Scale (µg/dL, piecewise)',
        criticalWarningTitle:
          'Marked / Critical Blood Lead Alert — Seek Medical Care & Do Not Self-Chelate',
        criticalWarningBody:
          'Blood lead ≥ 20 µg/dL (and especially ≥ 45 µg/dL / ≥ 2.1718 µmol/L) warrants prompt medical evaluation and urgent identification/removal of the lead source (occupational dust/fumes, leaded paint/pipes, contaminated remedies/cosmetics, glazed ceramics, etc.). Never self-administer chelating agents or unverified "detox" products, as unsupervised chelation can be dangerous.',
        clinicalNoteTitle:
          'No Safe Threshold · Recent Exposure vs. Bone Lead · Children & Pregnancy',
        clinicalNoteBody:
          'Whole blood lead primarily reflects recent exposure (plus mobilization from bone stores), whereas bone lead reflects long-term cumulative burden. Children (reference value ~3.5 µg/dL) and pregnant individuals are especially sensitive to neurodevelopmental and fetal risks; adult occupational exposure limits use separate regulatory criteria. Reference intervals vary by lab and population—always consult a physician.',
        bands: {
          below_child_ref: 'Below Pediatric Ref (< 3.5 µg/dL)',
          mild_elevated: 'Above Pediatric Ref (3.5–9.99 µg/dL)',
          moderate_elevated: 'Moderate Elevation (10.0–19.99 µg/dL)',
          high: 'Marked Elevation (20.0–44.99 µg/dL)',
          critical: 'Severe / Critical (≥ 45.0 µg/dL)',
        } as Record<BloodLeadBand, string>,
        refSectionTitle:
          'Blood Lead Common Reference Tiers & Table (Varies by Population & Lab)',
        refSectionSubtitle:
          'No safe threshold exists for lead. Pediatric screening commonly references ~3.5 µg/dL (35 µg/L, ~0.1689 µmol/L), whereas adult occupational standards use different action/removal criteria. Ranges vary by laboratory and population—for reference only and cannot replace medical judgment.',
        tableTitle: 'Whole Blood Lead (Pb) Reference Tier Table',
        colCategory: 'Reference Tier',
        colUgDl: 'µg/dL',
        colUgL: 'µg/L',
        colUmol: 'µmol/L',
        colNote: 'Clinical Context (Reference Only)',
        rowLabels: {
          below_child_ref: 'Below Pediatric Ref',
          mild_elevated: 'Above Pediatric Ref / Mild',
          moderate_elevated: 'Moderate Elevation',
          high: 'Marked Elevation',
          critical: 'Severe / Critical',
        } as Record<BloodLeadBand, string>,
        rowNotes: {
          below_child_ref:
            'Below the CDC pediatric blood lead reference value (~3.5 µg/dL), though no known safe lead level exists. Minimizing environmental exposure remains recommended.',
          mild_elevated:
            'At or above the pediatric reference value (~3.5 µg/dL). Check household/water/diet/parental take-home exposure sources and follow up with a physician; repeat testing as advised.',
          moderate_elevated:
            'Moderate elevation (10.0–19.99 µg/dL); historically above older pediatric poisoning thresholds. Identify and eliminate exposure sources promptly and seek medical evaluation.',
          high: 'Marked elevation (20.0–44.99 µg/dL). Overlaps with adult occupational medical surveillance/removal ranges in some regulations and requires active medical management in children and pregnant people.',
          critical:
            'Severe elevation (≥ 45.0 µg/dL). Requires prompt physician/toxicology evaluation and strict exposure removal. Do NOT attempt self-chelation.',
        } as Record<BloodLeadBand, string>,
        formulaSectionTitle: 'Conversion Basis & Key Clinical Caveats',
        caveats: [
          {
            title: 'Atomic-Weight Conversion Basis (Pb = 207.2 g/mol)',
            desc: `Calculated from elemental lead atomic weight (${PB_ATOMIC_WEIGHT} g/mol): 1 µg/dL = ${BLOOD_LEAD_UG_L_PER_UG_DL} µg/L = 10/${PB_ATOMIC_WEIGHT} ≈ ${BLOOD_LEAD_UMOL_PER_UG_DL.toFixed(4)} µmol/L (≈ 0.0483 µmol/L); 1 µg/L = ${BLOOD_LEAD_UG_DL_PER_UG_L} µg/dL ≈ ${BLOOD_LEAD_UMOL_PER_UG_L.toFixed(5)} µmol/L; conversely 1 µmol/L = ${PB_ATOMIC_WEIGHT} µg/L = ${BLOOD_LEAD_UG_DL_PER_UMOL} µg/dL.`,
          },
          {
            title: 'No Safe Threshold · Pediatric vs. Occupational Criteria',
            desc: 'There is no safe blood lead threshold. Pediatric screening uses ~3.5 µg/dL as a public-health reference value to prompt exposure investigation, while adult occupational guidelines apply distinct exposure limits depending on jurisdiction and industry.',
          },
          {
            title: 'Blood Lead (Recent) vs. Bone Lead (Cumulative) · Sensitive Groups',
            desc: 'Blood lead reflects recent exposure (weeks to ~1–2 months) plus bone turnover, whereas bone lead reflects years of cumulative storage. Children and pregnant people face heightened neurological and developmental risks even at lower levels.',
          },
          {
            title: 'Find Exposure Source & Consult a Doctor · Never Self-Chelate',
            desc: 'If blood lead is elevated, locate and stop exposure (water pipes, peeling paint, industrial dust, contaminated folk remedies/spices, pottery) and consult a clinician. Never self-treat with chelation drugs. Reference intervals vary by lab and population; cannot replace medical judgment.',
          },
        ],
        reportTitle: 'DevToolBox Whole Blood Lead Conversion Report',
        reportResultPrefix: 'Converted Whole Blood Lead (Pb)',
        reportBandPrefix: 'Common Reference Tier',
        reportBasisLine: `Conversion Basis: Pb = ${PB_ATOMIC_WEIGHT} g/mol, 1 µg/dL = 10 µg/L ≈ 0.0483 µmol/L (exact 10/${PB_ATOMIC_WEIGHT})`,
        reportDisclaimer:
          'Disclaimer: Reference intervals vary by lab and population (pediatric ref ~3.5 µg/dL; adult occupational limits differ; no safe threshold). Blood lead reflects recent exposure while bone lead is long-term storage; children & pregnancy are especially sensitive. Identify exposure sources and see a doctor—do NOT self-chelate. For reference only, cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported blood lead unit.',
          empty_value: 'Please enter a blood lead value.',
          invalid_value: 'Please enter a valid numeric blood lead value.',
          non_positive_value: 'Blood lead value must be greater than 0.',
          value_out_of_range: `Blood lead must be between ${MIN_BLOOD_LEAD_UG_DL}–${MAX_BLOOD_LEAD_UG_DL} µg/dL (${MIN_BLOOD_LEAD_UG_L}–${MAX_BLOOD_LEAD_UG_L} µg/L, ${MIN_BLOOD_LEAD_UMOL_L}–${MAX_BLOOD_LEAD_UMOL_L.toFixed(3)} µmol/L).`,
        } as Record<BloodLeadErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の判断に代わるものではありません・鉛に安全閾値なし・自己判断のキレート治療厳禁',
        disclaimerBody:
          '鉛に安全な閾値はなく、基準範囲は検査機関および対象集団により異なります（例：小児の参考値は約 3.5 µg/dL、成人の職業曝露管理基準は別口径）。血中鉛は主に直近の曝露を反映し、骨中鉛が長期蓄積を示します。特に小児と妊婦は感受性が高いため、高値の場合は曝露源を特定して受診してください。自己判断でのキレート剤・除鉛治療は絶対に行わないでください。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          low_2_0ug_dl: '2.0 µg/dL（3.5未満）',
          child_ref_3_5ug_dl: '3.5 µg/dL（小児参考値）',
          mild_50ug_l: '50 µg/L（5.0 µg/dL）',
          moderate_15ug_dl: '15 µg/dL（中等度上昇）',
          high_1_2umol: '1.2 µmol/L（24.86 µg/dL）',
          critical_45ug_dl: '45 µg/dL（著明高値）',
        } as Record<BloodLeadPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle: '全血鉛（Pb）単位換算（µg/dL ↔ µg/L ↔ µmol/L）',
        unitLabel: '全血鉛 入力単位',
        inputLabel: '全血鉛（Pb）実測値',
        inputHint:
          unit === 'ug_dl'
            ? `有効範囲: ${MIN_BLOOD_LEAD_UG_DL}–${MAX_BLOOD_LEAD_UG_DL} µg/dL · 1 µg/dL = ${BLOOD_LEAD_UG_L_PER_UG_DL} µg/L ≈ ${BLOOD_LEAD_UMOL_PER_UG_DL.toFixed(4)} µmol/L`
            : unit === 'ug_l'
              ? `有効範囲: ${MIN_BLOOD_LEAD_UG_L}–${MAX_BLOOD_LEAD_UG_L} µg/L · 1 µg/L = ${BLOOD_LEAD_UG_DL_PER_UG_L} µg/dL ≈ ${BLOOD_LEAD_UMOL_PER_UG_L.toFixed(5)} µmol/L`
              : `有効範囲: ${MIN_BLOOD_LEAD_UMOL_L}–${MAX_BLOOD_LEAD_UMOL_L.toFixed(3)} µmol/L · 1 µmol/L = ${BLOOD_LEAD_UG_DL_PER_UMOL} µg/dL = ${PB_ATOMIC_WEIGHT} µg/L`,
        resultsTitle: '換算結果と一般参考区分',
        factorLabels: {
          ug_dl: `µmol/L × ${BLOOD_LEAD_UG_DL_PER_UMOL}`,
          ug_l: `µg/dL × ${BLOOD_LEAD_UG_L_PER_UG_DL}`,
          umol_l: `1 µg/dL ≈ ${BLOOD_LEAD_UMOL_PER_UG_DL.toFixed(4)} µmol/L`,
        },
        spectrumTitle: '全血鉛 参考スケール (µg/dL・区間分割)',
        criticalWarningTitle:
          '著明な血中鉛上昇への注意 — 医療機関受診・自己キレート治療厳禁',
        criticalWarningBody:
          '血中鉛が 20 µg/dL 以上（特に 45 µg/dL 以上 / 2.1718 µmol/L 以上）の場合は、早急に医療機関へ相談し曝露源（作業粉塵・鉛管/塗料・伝統薬や顔料等）の特定と遮断が必要です。医師の指示なしにキレート薬や民間除鉛法を自己使用しないでください。',
        clinicalNoteTitle:
          '安全閾値なし・血中鉛（直近）vs 骨中鉛（長期蓄積）・小児と妊婦の配慮',
        clinicalNoteBody:
          '血中鉛は主に最近の曝露（数週間〜数か月）を反映し、長期蓄積は骨中鉛に蓄えられます。小児（参考値約 3.5 µg/dL）と妊婦は神経発達や胎児への影響を受けやすく特に注意が必要です。成人の職業曝露限度は別基準が適用されます。基準範囲は検査機関・集団により異なります。',
        bands: {
          below_child_ref: '小児参考値未満（< 3.5 µg/dL）',
          mild_elevated: '小児参考値以上（3.5–9.99 µg/dL）',
          moderate_elevated: '中等度上昇域（10.0–19.99 µg/dL）',
          high: '高値域（20.0–44.99 µg/dL）',
          critical: '著明高値域（≥ 45.0 µg/dL）',
        } as Record<BloodLeadBand, string>,
        refSectionTitle: '全血鉛の一般参考区分と対照表（対象集団・検査機関により異なる）',
        refSectionSubtitle:
          '鉛には安全な閾値がありません。小児の参考値目安は約 3.5 µg/dL（35 µg/L・0.1689 µmol/L）ですが、成人の職業曝露基準とは異なります。基準範囲は検査機関や集団によって異なるため参考用であり、医師の判断に代わるものではありません。',
        tableTitle: '全血鉛（Pb）参考区分対照表',
        colCategory: '参考区分',
        colUgDl: 'µg/dL',
        colUgL: 'µg/L',
        colUmol: 'µmol/L',
        colNote: '補足説明（参考用）',
        rowLabels: {
          below_child_ref: '小児参考値未満',
          mild_elevated: '軽度上昇（小児参考値以上）',
          moderate_elevated: '中等度上昇',
          high: '著明上昇',
          critical: '重度・緊急評価域',
        } as Record<BloodLeadBand, string>,
        rowNotes: {
          below_child_ref:
            '小児参考値（約 3.5 µg/dL）を下回る区分ですが、鉛に安全閾値はありません。引き続き環境中の曝露低減が望まれます。',
          mild_elevated:
            '小児参考値（約 3.5 µg/dL）以上。飲料水・住環境・保護者作業着由来の持ち帰りなど曝露源の確認と医師のフォローが推奨されます。',
          moderate_elevated:
            '中等度上昇域（10.0–19.99 µg/dL）。曝露源の早急な特定・遮断と医師による評価・再検査が必要です。',
          high: '高値域（20.0–44.99 µg/dL）。一部の成人職業曝露管理基準とも重なる水準であり、小児や妊婦では積極的な医療対応が必要です。',
          critical:
            '著明高値域（≥ 45.0 µg/dL）。速やかに専門医へ受診し曝露源を遮断してください。自己判断のキレート治療は絶対に行わないでください。',
        } as Record<BloodLeadBand, string>,
        formulaSectionTitle: '換算係数口径と臨床上の注意点',
        caveats: [
          {
            title: '鉛原子量（Pb = 207.2 g/mol）に基づく換算口径',
            desc: `鉛原子量 ${PB_ATOMIC_WEIGHT} g/mol より、1 µg/dL = ${BLOOD_LEAD_UG_L_PER_UG_DL} µg/L = 10/${PB_ATOMIC_WEIGHT} ≈ ${BLOOD_LEAD_UMOL_PER_UG_DL.toFixed(4)} µmol/L（≈ 0.0483 µmol/L）、1 µg/L = ${BLOOD_LEAD_UG_DL_PER_UG_L} µg/dL ≈ ${BLOOD_LEAD_UMOL_PER_UG_L.toFixed(5)} µmol/L、逆に 1 µmol/L = ${PB_ATOMIC_WEIGHT} µg/L = ${BLOOD_LEAD_UG_DL_PER_UMOL} µg/dL です。`,
          },
          {
            title: '鉛に安全閾値なし・小児参考値と成人職業基準の違い',
            desc: '鉛は低濃度でも悪影響があり安全閾値はありません。小児では約 3.5 µg/dL が曝露調査の目安とされますが、成人職業曝露（鉛作業者）では法令・産業衛生基準による別の管理値が用いられます。',
          },
          {
            title: '血中鉛（直近曝露）vs 骨中鉛（長期蓄積）・高感受性群',
            desc: '血中鉛は主に直近の曝露（および骨からの動員）を反映し、長期蓄積は骨に蓄えられます。小児および妊娠中は特に感受性が高いため慎重な評価が必要です。',
          },
          {
            title: '曝露源調査と受診・自己キレート禁止・検査機関差',
            desc: '高値時は鉛管・塗装剥離・職業粉塵・汚染された民間薬や食器などの曝露源を調べて医師を受診し、自己判断での除鉛・キレート療法は行わないでください。基準範囲は検査機関・集団で異なり、医師の判断に代わるものではありません。',
          },
        ],
        reportTitle: 'DevToolBox 全血鉛単位換算レポート',
        reportResultPrefix: '換算結果（全血鉛 Pb）',
        reportBandPrefix: '一般参考区分',
        reportBasisLine: `換算係数口径: Pb = ${PB_ATOMIC_WEIGHT} g/mol、1 µg/dL = 10 µg/L ≈ 0.0483 µmol/L（厳密値 10/${PB_ATOMIC_WEIGHT}）`,
        reportDisclaimer:
          '免責事項: 基準範囲は検査機関と集団（小児参考値約 3.5 µg/dL、成人職業基準は別口径、安全閾値なし）により異なります。血中鉛は直近曝露・骨中鉛は長期蓄積を示し、小児・妊婦は特に敏感です。上昇時は曝露源を調べ受診し自己キレート治療は行わないでください。参考用であり医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応の血中鉛単位です。',
          empty_value: '血中鉛の値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_BLOOD_LEAD_UG_DL}–${MAX_BLOOD_LEAD_UG_DL} µg/dL（${MIN_BLOOD_LEAD_UG_L}–${MAX_BLOOD_LEAD_UG_L} µg/L、${MIN_BLOOD_LEAD_UMOL_L}–${MAX_BLOOD_LEAD_UMOL_L.toFixed(3)} µmol/L）です。`,
        } as Record<BloodLeadErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 铅无安全阈值 · 升高须查暴露源并就医、切勿自行驱铅',
      disclaimerBody:
        '医学上认为人体对铅不存在已知的安全阈值，且参考区间因实验室与人群而异（如儿童血铅常见参考值约为 3.5 µg/dL，而成人职业接触限值口径不同）。血铅主要反映近期暴露（骨铅才反映长期蓄积），儿童与孕期对铅神经发育及胎儿毒性尤其敏感；若数值升高，请排查并脱离暴露源并及时就医，切勿自行服用驱铅药物或偏方。',
      presetsLabel: '快捷预设',
      presetNames: {
        low_2_0ug_dl: '2.0 µg/dL（< 3.5）',
        child_ref_3_5ug_dl: '3.5 µg/dL（儿童参考值）',
        mild_50ug_l: '50 µg/L（5.0 µg/dL）',
        moderate_15ug_dl: '15 µg/dL（中度升高）',
        high_1_2umol: '1.2 µmol/L（24.86 µg/dL）',
        critical_45ug_dl: '45 µg/dL（重度升高）',
      } as Record<BloodLeadPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle: '全血铅三单位双向换算（µg/dL ↔ µg/L ↔ µmol/L）',
      unitLabel: '全血铅输入单位',
      inputLabel: '全血铅（Pb）实测值',
      inputHint:
        unit === 'ug_dl'
          ? `有效范围：${MIN_BLOOD_LEAD_UG_DL}–${MAX_BLOOD_LEAD_UG_DL} µg/dL · 1 µg/dL = ${BLOOD_LEAD_UG_L_PER_UG_DL} µg/L ≈ ${BLOOD_LEAD_UMOL_PER_UG_DL.toFixed(4)} µmol/L`
          : unit === 'ug_l'
            ? `有效范围：${MIN_BLOOD_LEAD_UG_L}–${MAX_BLOOD_LEAD_UG_L} µg/L · 1 µg/L = ${BLOOD_LEAD_UG_DL_PER_UG_L} µg/dL ≈ ${BLOOD_LEAD_UMOL_PER_UG_L.toFixed(5)} µmol/L`
            : `有效范围：${MIN_BLOOD_LEAD_UMOL_L}–${MAX_BLOOD_LEAD_UMOL_L.toFixed(3)} µmol/L · 1 µmol/L = ${BLOOD_LEAD_UG_DL_PER_UMOL} µg/dL = ${PB_ATOMIC_WEIGHT} µg/L`,
      resultsTitle: '换算结果与常见参考区间定位',
      factorLabels: {
        ug_dl: `µmol/L × ${BLOOD_LEAD_UG_DL_PER_UMOL}`,
        ug_l: `µg/dL × ${BLOOD_LEAD_UG_L_PER_UG_DL}`,
        umol_l: `1 µg/dL ≈ ${BLOOD_LEAD_UMOL_PER_UG_DL.toFixed(4)} µmol/L`,
      },
      spectrumTitle: '全血铅参考刻度 (µg/dL·分段刻度)',
      criticalWarningTitle:
        '显著 / 重度血铅升高提示 — 请及时就医排查暴露源、切勿自行驱铅',
      criticalWarningBody:
        '全血铅达到 ≥ 20 µg/dL（尤其 ≥ 45 µg/dL 或 ≥ 2.1718 µmol/L）属于显著/重度升高，应尽快就医评估并立即排查及脱离铅暴露源（如含铅粉尘/烟气、老化含铅油漆或水管、不明来源偏方/锡器/彩釉餐具等）。严禁自行购买使用驱铅螯合剂或“排铅保健品”，错误驱铅可引起严重不良反应甚至加重再分布损伤。',
      clinicalNoteTitle:
        '铅无安全阈值 · 血铅反映近期暴露 vs 骨铅长期蓄积 · 儿童与孕期高敏感',
      clinicalNoteBody:
        '血铅主要反映近期几周至数月的铅暴露水平（及部分骨铅释放），而骨骼是铅长期蓄积的主要部位。儿童（参考值约 3.5 µg/dL）与孕期对铅尤为敏感；成人职业接触限值则按岗位与职业卫生标准另行规定。不同实验室和人群参考区间有差异，结果仅供参考，不能替代医生判断。',
      bands: {
        below_child_ref: '低于儿童参考值（< 3.5 µg/dL）',
        mild_elevated: '高于儿童参考值（3.5–9.99 µg/dL）',
        moderate_elevated: '中度升高参考区间（10.0–19.99 µg/dL）',
        high: '显著升高参考区间（20.0–44.99 µg/dL）',
        critical: '重度升高参考区间（≥ 45.0 µg/dL）',
      } as Record<BloodLeadBand, string>,
      refSectionTitle:
        '全血铅常见参考区间提示与对照表（因实验室与人群而异）',
      refSectionSubtitle:
        '铅无安全阈值。儿童筛查常用参考值约为 3.5 µg/dL（35 µg/L，约 0.1689 µmol/L），成人职业接触限值口径与普通人群不同。下表仅为常见参考分层，实际判定因实验室、年龄段、孕期及职业标准而异，仅供参考，不能替代医生判断。',
      tableTitle: '全血铅（Pb）常见参考分层对照表',
      colCategory: '参考分层',
      colUgDl: 'µg/dL',
      colUgL: 'µg/L',
      colUmol: 'µmol/L',
      colNote: '临床与生活提示（仅供参考）',
      rowLabels: {
        below_child_ref: '低于儿童参考值',
        mild_elevated: '高于儿童参考值 / 轻度',
        moderate_elevated: '中度升高区间',
        high: '显著升高区间',
        critical: '重度 / 紧急评估区间',
      } as Record<BloodLeadBand, string>,
      rowNotes: {
        below_child_ref:
          '低于常见儿童血铅参考值（约 3.5 µg/dL），但铅并无安全阈值，仍建议日常减少含铅环境接触并保持洗手与均衡饮食。',
        mild_elevated:
          '达到或高于儿童参考值（约 3.5 µg/dL）。建议排查家庭环境（老旧油漆灰尘、供水管道、进口/自制器皿、家长职业粉尘带回家等）并由医生随访复查。',
        moderate_elevated:
          '中度升高区间（10.0–19.99 µg/dL，亦即 100–199.9 µg/L）。需高度重视暴露源排查与脱离，并由医生结合年龄/孕期及症状评估复测。',
        high: '显著升高区间（20.0–44.99 µg/dL）。部分成人职业卫生医学观察或调离岗位限值落在此区间附近；儿童及孕期人群须积极就医处理。',
        critical:
          '重度升高区间（≥ 45.0 µg/dL）。应尽快前往医院职业病科、中毒科或儿科专科就诊并彻底脱离暴露源，严禁自行驱铅治疗。',
      } as Record<BloodLeadBand, string>,
      formulaSectionTitle: '换算系数口径与临床注意事项',
      caveats: [
        {
          title: '基于铅原子量（Pb ≈ 207.2 g/mol）的换算口径',
          desc: `按铅标准原子量 ${PB_ATOMIC_WEIGHT} g/mol 计算：1 µg/dL = ${BLOOD_LEAD_UG_L_PER_UG_DL} µg/L = 10/${PB_ATOMIC_WEIGHT} ≈ ${BLOOD_LEAD_UMOL_PER_UG_DL.toFixed(4)} µmol/L（常用约 0.0483 µmol/L），1 µg/L = ${BLOOD_LEAD_UG_DL_PER_UG_L} µg/dL ≈ ${BLOOD_LEAD_UMOL_PER_UG_L.toFixed(5)} µmol/L；反向 1 µmol/L = ${PB_ATOMIC_WEIGHT} µg/L = ${BLOOD_LEAD_UG_DL_PER_UMOL} µg/dL。`,
        },
        {
          title: '铅无安全阈值 · 儿童参考值 vs 成人职业限值',
          desc: '铅在极低浓度下仍可能造成危害，没有绝对安全阈值。儿童参考值（约 3.5 µg/dL）用于尽早发现潜在暴露；成人职业接触人群适用专门的职业健康监护限值，两者口径不可混淆。',
        },
        {
          title: '血铅反映近期暴露 vs 骨铅为长期蓄积 · 敏感人群',
          desc: '全血铅主要反映近期暴露及部分骨骼缓慢释放，而骨骼储存了体内大部分长期蓄积的铅。儿童神经系统与孕期母胎对铅尤为敏感，需更严格防护。',
        },
        {
          title: '升高须查暴露源并就医 · 切勿自行驱铅 · 因机构而异',
          desc: '发现血铅升高应先查明并脱离暴露源并由专科医生评估，切勿自行服用驱铅药或保健品。不同实验室及人群参考区间存在差异，本工具仅供参考，不能替代医生判断。',
        },
      ],
      reportTitle: 'DevToolBox 全血铅单位换算报告',
      reportResultPrefix: '全血铅换算结果（Pb）',
      reportBandPrefix: '常见参考分层定位',
      reportBasisLine: `换算系数口径：铅原子量 Pb ≈ ${PB_ATOMIC_WEIGHT} g/mol，1 µg/dL = 10 µg/L ≈ 0.0483 µmol/L（精确值 10/${PB_ATOMIC_WEIGHT}）`,
      reportDisclaimer:
        '免责声明：参考区间因实验室与人群而异（如儿童血铅参考值约 3.5 µg/dL、成人职业接触限值口径不同，铅无安全阈值）。血铅反映近期暴露、骨铅为长期蓄积，儿童与孕期尤其敏感；升高须查暴露源并就医、不要自行驱铅。仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的血铅单位。',
        empty_value: '请输入全血铅数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '全血铅数值必须大于 0。',
        value_out_of_range: `请输入有效全血铅范围：${MIN_BLOOD_LEAD_UG_DL}–${MAX_BLOOD_LEAD_UG_DL} µg/dL（${MIN_BLOOD_LEAD_UG_L}–${MAX_BLOOD_LEAD_UG_L} µg/L，${MIN_BLOOD_LEAD_UMOL_L}–${MAX_BLOOD_LEAD_UMOL_L.toFixed(3)} µmol/L）。`,
      } as Record<BloodLeadErrorCode, string>,
    }
  }, [language, unit])

  const handleUnitSwitch = (nextUnit: BloodLeadUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertBloodLead(parsed, unit, nextUnit)
      setValue(formatInputForUnit(converted, nextUnit))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: BloodLeadPreset) => {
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
                {BLOOD_LEAD_UNIT_OPTIONS.map(opt => (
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
                htmlFor="blood-lead-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="blood-lead-value-input"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {BLOOD_LEAD_UNIT_OPTIONS.find(u => u.id === unit)?.label}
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
                    <th className="py-2 pr-3 font-medium">{ui.colUgDl}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colUgL}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colUmol}</th>
                    <th className="py-2 font-medium">{ui.colNote}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                  {BLOOD_LEAD_REFERENCE_RANGES.map(row => {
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
