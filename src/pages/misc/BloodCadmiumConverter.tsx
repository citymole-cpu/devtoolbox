import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  BLOOD_CADMIUM_HIGH_MIN_UG_L,
  BLOOD_CADMIUM_NMOL_PER_UG_DL,
  BLOOD_CADMIUM_NMOL_PER_UG_L,
  BLOOD_CADMIUM_NON_SMOKER_MAX_UG_L,
  BLOOD_CADMIUM_OCCUPATIONAL_MIN_UG_L,
  BLOOD_CADMIUM_REFERENCE_RANGES,
  BLOOD_CADMIUM_UG_DL_PER_UG_L,
  BLOOD_CADMIUM_UG_L_PER_NMOL,
  BLOOD_CADMIUM_UG_L_PER_UG_DL,
  CD_ATOMIC_WEIGHT,
  MAX_BLOOD_CADMIUM_NMOL_L,
  MAX_BLOOD_CADMIUM_UG_DL,
  MAX_BLOOD_CADMIUM_UG_L,
  MIN_BLOOD_CADMIUM_NMOL_L,
  MIN_BLOOD_CADMIUM_UG_DL,
  MIN_BLOOD_CADMIUM_UG_L,
  convertBloodCadmium,
  parseAndCalculateBloodCadmium,
  type BloodCadmiumBand,
  type BloodCadmiumErrorCode,
  type BloodCadmiumUnit,
} from '../../lib/bloodCadmiumConverter'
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

interface BloodCadmiumPreset {
  id:
    | 'non_smoker_0_5ug_l'
    | 'boundary_1_0ug_l'
    | 'smoker_0_25ug_dl'
    | 'occupational_5_0ug_l'
    | 'elevated_88_96nmol'
    | 'high_15ug_l'
  unit: BloodCadmiumUnit
  value: string
}

const PRESETS: readonly BloodCadmiumPreset[] = [
  { id: 'non_smoker_0_5ug_l', unit: 'ug_l', value: '0.5' },
  { id: 'boundary_1_0ug_l', unit: 'ug_l', value: '1.0' },
  { id: 'smoker_0_25ug_dl', unit: 'ug_dl', value: '0.25' },
  { id: 'occupational_5_0ug_l', unit: 'ug_l', value: '5.0' },
  { id: 'elevated_88_96nmol', unit: 'nmol_l', value: '88.96' },
  { id: 'high_15ug_l', unit: 'ug_l', value: '15' },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAND_BADGE_COLORS: Record<BloodCadmiumBand, string> = {
  non_smoker_typical:
    'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800',
  mild_elevated:
    'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800',
  occupational_watch:
    'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/40 dark:text-orange-300 dark:border-orange-800',
  high_alert:
    'bg-red-100 text-red-900 border-red-300 dark:bg-red-950/60 dark:text-red-200 dark:border-red-800',
}

interface SpectrumSegment {
  band: BloodCadmiumBand
  min: number
  max: number
  startPct: number
  widthPct: number
  color: string
  title: string
}

const SPECTRUM_MAX_DISPLAY_UG_L = 15

const SPECTRUM_SEGMENTS: readonly SpectrumSegment[] = [
  {
    band: 'non_smoker_typical',
    min: MIN_BLOOD_CADMIUM_UG_L,
    max: BLOOD_CADMIUM_NON_SMOKER_MAX_UG_L,
    startPct: 0,
    widthPct: 24,
    color: 'bg-emerald-500',
    title: '< 1.00 µg/L',
  },
  {
    band: 'mild_elevated',
    min: BLOOD_CADMIUM_NON_SMOKER_MAX_UG_L,
    max: BLOOD_CADMIUM_OCCUPATIONAL_MIN_UG_L,
    startPct: 24,
    widthPct: 28,
    color: 'bg-amber-400',
    title: '1.00 – 4.99 µg/L',
  },
  {
    band: 'occupational_watch',
    min: BLOOD_CADMIUM_OCCUPATIONAL_MIN_UG_L,
    max: BLOOD_CADMIUM_HIGH_MIN_UG_L,
    startPct: 52,
    widthPct: 24,
    color: 'bg-orange-500',
    title: '5.00 – 9.99 µg/L',
  },
  {
    band: 'high_alert',
    min: BLOOD_CADMIUM_HIGH_MIN_UG_L,
    max: SPECTRUM_MAX_DISPLAY_UG_L,
    startPct: 76,
    widthPct: 24,
    color: 'bg-red-600',
    title: '≥ 10.00 µg/L',
  },
] as const

const SPECTRUM_TICKS: readonly { pct: number; label: string }[] = [
  { pct: 0, label: '0.05' },
  { pct: 24, label: '1.0' },
  { pct: 52, label: '5.0' },
  { pct: 76, label: '10.0' },
  { pct: 100, label: '15+' },
]

function computeGaugePct(ugL: number): number {
  for (const seg of SPECTRUM_SEGMENTS) {
    if (ugL < seg.max - 1e-9 || seg.band === 'high_alert') {
      const span = seg.max - seg.min
      const ratio =
        span > 0 ? Math.max(0, Math.min(1, (ugL - seg.min) / span)) : 0
      const pct = seg.startPct + ratio * seg.widthPct
      return Math.max(1, Math.min(99, pct))
    }
  }
  return 99
}

const BLOOD_CADMIUM_UNIT_OPTIONS: readonly {
  id: BloodCadmiumUnit
  label: string
}[] = [
  { id: 'ug_l', label: 'µg/L' },
  { id: 'ug_dl', label: 'µg/dL' },
  { id: 'nmol_l', label: 'nmol/L' },
]

function formatInputForUnit(val: number, unit: BloodCadmiumUnit): string {
  if (unit === 'ug_l') return val.toFixed(2)
  if (unit === 'ug_dl') return val.toFixed(3)
  return val.toFixed(2)
}

export default function BloodCadmiumConverter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<BloodCadmiumUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculateBloodCadmium({ value, unit }),
    [value, unit]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const error = !result.ok && 'error' in result ? result.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle:
          'For Reference Only · Cannot Replace Medical Judgment · Investigate Exposure & Never Self-Chelate',
        disclaimerBody:
          'Reference intervals vary by laboratory, population, and smoking status (non-smoking general populations are typically below ~1 µg/L, smokers are substantially higher, and occupational exposure limits follow separate criteria). Whole blood cadmium primarily reflects recent exposure (while urine cadmium better reflects long-term kidney accumulation), and cadmium mainly damages the kidneys and bones. If elevated, identify exposure sources (smoking, occupational fumes/dust, contaminated food) and consult a physician—do NOT attempt unsupervised chelation or "cadmium detox".',
        presetsLabel: 'Quick Presets',
        presetNames: {
          non_smoker_0_5ug_l: '0.5 µg/L (Non-smoker)',
          boundary_1_0ug_l: '1.0 µg/L (8.90 nmol/L)',
          smoker_0_25ug_dl: '0.25 µg/dL (2.5 µg/L)',
          occupational_5_0ug_l: '5.0 µg/L (Occ. Ref)',
          elevated_88_96nmol: '88.96 nmol/L (10 µg/L)',
          high_15ug_l: '15 µg/L (High)',
        } as Record<BloodCadmiumPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle: 'Whole Blood Cadmium Converter (µg/L ↔ µg/dL ↔ nmol/L)',
        unitLabel: 'Whole Blood Cadmium Input Unit',
        inputLabel: 'Whole Blood Cadmium (Cd) Value',
        inputHint:
          unit === 'ug_l'
            ? `Valid range: ${MIN_BLOOD_CADMIUM_UG_L}–${MAX_BLOOD_CADMIUM_UG_L} µg/L · 1 µg/L = ${BLOOD_CADMIUM_UG_DL_PER_UG_L} µg/dL ≈ ${BLOOD_CADMIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`
            : unit === 'ug_dl'
              ? `Valid range: ${MIN_BLOOD_CADMIUM_UG_DL}–${MAX_BLOOD_CADMIUM_UG_DL} µg/dL · 1 µg/dL = ${BLOOD_CADMIUM_UG_L_PER_UG_DL} µg/L ≈ ${BLOOD_CADMIUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
              : `Valid range: ${MIN_BLOOD_CADMIUM_NMOL_L}–${MAX_BLOOD_CADMIUM_NMOL_L} nmol/L · 1 nmol/L = ${BLOOD_CADMIUM_UG_L_PER_NMOL} µg/L`,
        resultsTitle: 'Converted Values & Common Reference Tier',
        factorLabels: {
          ug_l: `nmol/L × ${BLOOD_CADMIUM_UG_L_PER_NMOL}`,
          ug_dl: `µg/L × ${BLOOD_CADMIUM_UG_DL_PER_UG_L}`,
          nmol_l: `1 µg/L ≈ ${BLOOD_CADMIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
        },
        spectrumTitle: 'Whole Blood Cadmium Reference Scale (µg/L, piecewise)',
        criticalWarningTitle:
          'Elevated Blood Cadmium Alert — Check Exposure Sources, See a Doctor & Never Self-Chelate',
        criticalWarningBody:
          'Whole blood cadmium ≥ 5.0 µg/L (and especially ≥ 10.0 µg/L / ≥ 88.96 nmol/L) approaches or exceeds typical occupational surveillance thresholds. Identify and stop exposure sources (tobacco smoke, welding/battery/smelting dust or fumes, contaminated rice/shellfish/offal), consult a physician to evaluate kidney and bone health, and NEVER take unsupervised chelating agents or unverified detox products.',
        clinicalNoteTitle:
          'Blood Cd (Recent Exposure) vs. Urine Cd (Kidney Storage) · Renal & Bone Risk',
        clinicalNoteBody:
          'Blood cadmium mainly reflects recent exposure (weeks to a few months), whereas urinary cadmium better reflects cumulative long-term storage in the renal cortex. Chronic cadmium accumulation primarily harms kidney tubules and bone mineral density. Reference ranges differ by laboratory, age, smoking status, and occupational regulations—cannot replace medical judgment.',
        bands: {
          non_smoker_typical: 'Typical Non-Smoker Range (< 1.0 µg/L)',
          mild_elevated: 'Mild Elevation / Smoker Overlap (1.0–4.99 µg/L)',
          occupational_watch: 'Occupational Watch Range (5.0–9.99 µg/L)',
          high_alert: 'High Elevation (≥ 10.0 µg/L)',
        } as Record<BloodCadmiumBand, string>,
        refSectionTitle:
          'Whole Blood Cadmium Reference Prompts & Table (Varies by Lab & Population)',
        refSectionSubtitle:
          'Non-smoking general populations usually have blood cadmium below ~1 µg/L (~8.90 nmol/L), smokers often measure noticeably higher, and occupational exposure limits apply separate criteria. Reference intervals vary by laboratory and population—for reference only and cannot replace medical judgment.',
        tableTitle: 'Whole Blood Cadmium (Cd) Reference Tier Table',
        colCategory: 'Reference Tier',
        colUgL: 'µg/L',
        colUgDl: 'µg/dL',
        colNmol: 'nmol/L',
        colNote: 'Clinical Context (Reference Only)',
        rowLabels: {
          non_smoker_typical: 'Non-Smoker Typical',
          mild_elevated: 'Mild / Smoker Overlap',
          occupational_watch: 'Occupational Watch',
          high_alert: 'High Elevation',
        } as Record<BloodCadmiumBand, string>,
        rowNotes: {
          non_smoker_typical:
            'Typical background range for most non-smoking adults (< ~1 µg/L). Still minimize tobacco smoke and contaminated dietary/environmental exposure.',
          mild_elevated:
            'Above typical non-smoker background (1.0–4.99 µg/L); commonly seen in smokers (who often have 2–5× higher blood Cd) or mild environmental/dietary exposure.',
          occupational_watch:
            'Noticeably elevated (5.0–9.99 µg/L); overlaps with common occupational biological exposure indices (~5 µg/L depending on standard). Review workplace/dietary/smoking sources with a clinician.',
          high_alert:
            'Significantly elevated (≥ 10.0 µg/L). Promptly investigate and remove exposure sources and seek medical evaluation for kidney and bone health. Do NOT self-chelate.',
        } as Record<BloodCadmiumBand, string>,
        formulaSectionTitle: 'Conversion Basis & Key Clinical Caveats',
        caveats: [
          {
            title: 'Atomic-Weight Conversion Basis (Cd ≈ 112.41 g/mol)',
            desc: `Calculated from cadmium atomic weight (${CD_ATOMIC_WEIGHT} g/mol): 1 µg/L = ${BLOOD_CADMIUM_UG_DL_PER_UG_L} µg/dL = 1000/${CD_ATOMIC_WEIGHT} ≈ ${BLOOD_CADMIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L (≈ 8.90 nmol/L); 1 µg/dL = ${BLOOD_CADMIUM_UG_L_PER_UG_DL} µg/L ≈ ${BLOOD_CADMIUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L; conversely 1 nmol/L = ${BLOOD_CADMIUM_UG_L_PER_NMOL} µg/L = 0.011241 µg/dL.`,
          },
          {
            title: 'Non-Smokers vs. Smokers & Occupational Limits',
            desc: 'Non-smoking general populations generally stay below ~1 µg/L, whereas tobacco smoke is a major source of cadmium and smokers show significantly higher levels. Occupational exposure limits (often around 5 µg/L in blood) use distinct regulatory criteria.',
          },
          {
            title: 'Blood Cd (Recent) vs. Urine Cd (Long-Term Kidney Storage)',
            desc: 'Blood cadmium primarily reflects recent exposure, while urine cadmium better reflects long-term cadmium accumulation in the kidneys. Chronic exposure mainly damages renal tubules and bone mineralization.',
          },
          {
            title: 'Check Exposure Sources, See a Doctor & Never Self-Chelate',
            desc: 'If blood cadmium is elevated, investigate smoking, occupational dust/fumes, and contaminated food (shellfish, offal, contaminated crops) and consult a physician. Never self-administer chelating drugs. Reference intervals vary by lab and population; cannot replace medical judgment.',
          },
        ],
        reportTitle: 'DevToolBox Whole Blood Cadmium Conversion Report',
        reportResultPrefix: 'Converted Whole Blood Cadmium (Cd)',
        reportBandPrefix: 'Common Reference Tier',
        reportBasisLine: `Conversion Basis: Cd = ${CD_ATOMIC_WEIGHT} g/mol, 1 µg/L = 0.1 µg/dL ≈ 8.90 nmol/L (exact 1000/${CD_ATOMIC_WEIGHT})`,
        reportDisclaimer:
          'Disclaimer: Reference intervals vary by lab and population (non-smokers typically < ~1 µg/L; smokers higher; occupational limits differ). Blood Cd reflects recent exposure while urine Cd better reflects long-term kidney storage; cadmium mainly harms kidneys and bones. Check exposure sources (smoking, occupation, contaminated food) and see a doctor—do NOT self-chelate. For reference only, cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported blood cadmium unit.',
          empty_value: 'Please enter a blood cadmium value.',
          invalid_value: 'Please enter a valid numeric blood cadmium value.',
          non_positive_value: 'Blood cadmium value must be greater than 0.',
          value_out_of_range: `Blood cadmium must be between ${MIN_BLOOD_CADMIUM_UG_L}–${MAX_BLOOD_CADMIUM_UG_L} µg/L (${MIN_BLOOD_CADMIUM_UG_DL}–${MAX_BLOOD_CADMIUM_UG_DL} µg/dL, ${MIN_BLOOD_CADMIUM_NMOL_L}–${MAX_BLOOD_CADMIUM_NMOL_L} nmol/L).`,
        } as Record<BloodCadmiumErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の判断に代わるものではありません・曝露源の確認と受診を・自己キレート排泄厳禁',
        disclaimerBody:
          '基準範囲は検査機関・集団・喫煙歴により異なります（非喫煙の一般集団では約 1 µg/L 未満が多く、喫煙者は有意に高値となり、職業曝露管理基準は別口径です）。血中カドミウムは主に直近の曝露を反映し、尿中カドミウムが腎臓への長期蓄積をより反映します。カドミウムは主に腎臓と骨に障害を与えるため、高値の場合は喫煙・職業粉塵/ヒューム・汚染食品などの曝露源を確認して受診してください。自己判断の排泄・キレート治療は行わないでください。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          non_smoker_0_5ug_l: '0.5 µg/L（非喫煙目安）',
          boundary_1_0ug_l: '1.0 µg/L（8.90 nmol/L）',
          smoker_0_25ug_dl: '0.25 µg/dL（2.5 µg/L）',
          occupational_5_0ug_l: '5.0 µg/L（職業参考）',
          elevated_88_96nmol: '88.96 nmol/L（10 µg/L）',
          high_15ug_l: '15 µg/L（著明高値）',
        } as Record<BloodCadmiumPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle: '全血カドミウム（Cd）単位換算（µg/L ↔ µg/dL ↔ nmol/L）',
        unitLabel: '全血カドミウム 入力単位',
        inputLabel: '全血カドミウム（Cd）実測値',
        inputHint:
          unit === 'ug_l'
            ? `有効範囲: ${MIN_BLOOD_CADMIUM_UG_L}–${MAX_BLOOD_CADMIUM_UG_L} µg/L · 1 µg/L = ${BLOOD_CADMIUM_UG_DL_PER_UG_L} µg/dL ≈ ${BLOOD_CADMIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`
            : unit === 'ug_dl'
              ? `有効範囲: ${MIN_BLOOD_CADMIUM_UG_DL}–${MAX_BLOOD_CADMIUM_UG_DL} µg/dL · 1 µg/dL = ${BLOOD_CADMIUM_UG_L_PER_UG_DL} µg/L ≈ ${BLOOD_CADMIUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
              : `有効範囲: ${MIN_BLOOD_CADMIUM_NMOL_L}–${MAX_BLOOD_CADMIUM_NMOL_L} nmol/L · 1 nmol/L = ${BLOOD_CADMIUM_UG_L_PER_NMOL} µg/L`,
        resultsTitle: '換算結果と一般参考区分',
        factorLabels: {
          ug_l: `nmol/L × ${BLOOD_CADMIUM_UG_L_PER_NMOL}`,
          ug_dl: `µg/L × ${BLOOD_CADMIUM_UG_DL_PER_UG_L}`,
          nmol_l: `1 µg/L ≈ ${BLOOD_CADMIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
        },
        spectrumTitle: '全血カドミウム 参考スケール (µg/L・区間分割)',
        criticalWarningTitle:
          '血中カドミウム上昇への注意 — 曝露源の特定と受診・自己排泄治療厳禁',
        criticalWarningBody:
          '全血カドミウムが 5.0 µg/L 以上（特に 10.0 µg/L 以上 / 88.96 nmol/L 以上）の場合は、一般的な職業健康管理基準に接近または超過しています。喫煙、溶接・電池・精錬等の職業曝露、汚染された米・貝類・内臓等の曝露源を調べて遮断し、腎臓や骨の評価のため医師を受診してください。自己判断でのキレート剤や解毒製品の服用は厳禁です。',
        clinicalNoteTitle:
          '血中 Cd（直近曝露）vs 尿中 Cd（腎臓長期蓄積）・腎臓と骨への影響',
        clinicalNoteBody:
          '血中カドミウムは主に最近の曝露（数週間〜数か月）を反映し、腎皮質への長期蓄積は尿中カドミウムがよりよく反映します。慢性的な蓄積は主に腎尿細管障害や骨軟化・骨量低下を引き起こします。基準範囲は検査機関・集団により異なり、医師の判断に代わるものではありません。',
        bands: {
          non_smoker_typical: '非喫煙一般集団の目安（< 1.0 µg/L）',
          mild_elevated: '軽度上昇・喫煙者重複域（1.0–4.99 µg/L）',
          occupational_watch: '職業健康管理参考域（5.0–9.99 µg/L）',
          high_alert: '著明高値域（≥ 10.0 µg/L）',
        } as Record<BloodCadmiumBand, string>,
        refSectionTitle:
          '全血カドミウムの一般参考区分と対照表（検査機関・集団により異なる）',
        refSectionSubtitle:
          '非喫煙の一般集団では約 1 µg/L（約 8.90 nmol/L）未満であることが多く、喫煙者はより高値になります。職業曝露限度は別口径の基準が用いられます。基準範囲は検査機関や集団によって異なるため参考用であり、医師の判断に代わるものではありません。',
        tableTitle: '全血カドミウム（Cd）参考区分対照表',
        colCategory: '参考区分',
        colUgL: 'µg/L',
        colUgDl: 'µg/dL',
        colNmol: 'nmol/L',
        colNote: '補足説明（参考用）',
        rowLabels: {
          non_smoker_typical: '非喫煙一般目安',
          mild_elevated: '軽度上昇 / 喫煙者域',
          occupational_watch: '職業管理参考域',
          high_alert: '著明高値域',
        } as Record<BloodCadmiumBand, string>,
        rowNotes: {
          non_smoker_typical:
            '非喫煙の一般成人でよくみられる背景水準（約 1 µg/L 未満）。受動喫煙や環境曝露の低減が推奨されます。',
          mild_elevated:
            '非喫煙目安を上回る区分（1.0–4.99 µg/L）。喫煙者では非喫煙者より明らかに高い値が多く、軽度の食事・環境曝露でもみられます。',
          occupational_watch:
            '明らかな上昇域（5.0–9.99 µg/L）。一部の職業曝露生物学的許容値（約 5 µg/L 前後）と重なる水準であり、作業環境・喫煙・食事の確認と受診が推奨されます。',
          high_alert:
            '著明高値域（≥ 10.0 µg/L）。早急に曝露源を特定して遮断し、腎機能・骨代謝を含めた医師の評価を受けてください。自己判断の排泄治療は厳禁です。',
        } as Record<BloodCadmiumBand, string>,
        formulaSectionTitle: '換算係数口径と臨床上の注意点',
        caveats: [
          {
            title: 'カドミウム原子量（Cd ≈ 112.41 g/mol）に基づく換算口径',
            desc: `カドミウム原子量 ${CD_ATOMIC_WEIGHT} g/mol より、1 µg/L = ${BLOOD_CADMIUM_UG_DL_PER_UG_L} µg/dL = 1000/${CD_ATOMIC_WEIGHT} ≈ ${BLOOD_CADMIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L（≈ 8.90 nmol/L）、1 µg/dL = ${BLOOD_CADMIUM_UG_L_PER_UG_DL} µg/L ≈ ${BLOOD_CADMIUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L、逆に 1 nmol/L = ${BLOOD_CADMIUM_UG_L_PER_NMOL} µg/L = 0.011241 µg/dL です。`,
          },
          {
            title: '非喫煙者 vs 喫煙者・職業曝露基準の口径差',
            desc: '非喫煙一般集団は多くが約 1 µg/L 未満ですが、タバコにはカドミウムが含まれるため喫煙者は有意に高値となります。また職業曝露管理基準は一般集団とは別の基準値で運用されます。',
          },
          {
            title: '血中 Cd（直近曝露）vs 尿中 Cd（腎長期蓄積）・腎と骨の障害',
            desc: '血中カドミウムは主に最近の曝露を反映し、尿中カドミウムが腎臓での長期蓄積をよりよく反映します。カドミウムは主に腎臓（近位尿細管）と骨を障害します。',
          },
          {
            title: '曝露源調査と受診・自己キレート禁止・検査機関差',
            desc: '高値時は喫煙・職業粉塵/ヒューム・汚染食品等の曝露源を調べて受診し、自己判断のキレート・排泄療法は行わないでください。基準範囲は検査機関・集団で異なり、医師の判断に代わるものではありません。',
          },
        ],
        reportTitle: 'DevToolBox 全血カドミウム単位換算レポート',
        reportResultPrefix: '換算結果（全血カドミウム Cd）',
        reportBandPrefix: '一般参考区分',
        reportBasisLine: `換算係数口径: Cd = ${CD_ATOMIC_WEIGHT} g/mol、1 µg/L = 0.1 µg/dL ≈ 8.90 nmol/L（厳密値 1000/${CD_ATOMIC_WEIGHT}）`,
        reportDisclaimer:
          '免責事項: 基準範囲は検査機関と集団（非喫煙目安 < 約 1 µg/L、喫煙者は高値、職業基準は別口径）により異なります。血中 Cd は直近曝露・尿中 Cd は腎臓長期蓄積を反映し、主に腎臓と骨を障害します。上昇時は曝露源（喫煙・職業・汚染食品）を調べ受診し自己キレート排泄は行わないでください。参考用であり医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応の血中カドミウム単位です。',
          empty_value: '血中カドミウムの値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_BLOOD_CADMIUM_UG_L}–${MAX_BLOOD_CADMIUM_UG_L} µg/L（${MIN_BLOOD_CADMIUM_UG_DL}–${MAX_BLOOD_CADMIUM_UG_DL} µg/dL、${MIN_BLOOD_CADMIUM_NMOL_L}–${MAX_BLOOD_CADMIUM_NMOL_L} nmol/L）です。`,
        } as Record<BloodCadmiumErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 升高须查暴露源并就医 · 切勿自行排镉',
      disclaimerBody:
        '参考区间因实验室、人群及吸烟状况而异（非吸烟一般人群血镉多低于约 1 µg/L，吸烟者明显更高，而职业接触限值口径不同）。血镉主要反映近期暴露（尿镉更反映肾脏长期蓄积），镉主要损伤肾脏与骨骼；若数值升高，须排查暴露源（吸烟、职业接触、受污染食物等）并及时就医，切勿自行服用排镉/螯合药物或偏方。',
      presetsLabel: '快捷预设',
      presetNames: {
        non_smoker_0_5ug_l: '0.5 µg/L（非吸烟常见）',
        boundary_1_0ug_l: '1.0 µg/L（8.90 nmol/L）',
        smoker_0_25ug_dl: '0.25 µg/dL（2.5 µg/L）',
        occupational_5_0ug_l: '5.0 µg/L（职业参考）',
        elevated_88_96nmol: '88.96 nmol/L（10 µg/L）',
        high_15ug_l: '15 µg/L（显著升高）',
      } as Record<BloodCadmiumPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle: '全血镉三单位双向换算（µg/L ↔ µg/dL ↔ nmol/L）',
      unitLabel: '全血镉输入单位',
      inputLabel: '全血镉（Cd）实测值',
      inputHint:
        unit === 'ug_l'
          ? `有效范围：${MIN_BLOOD_CADMIUM_UG_L}–${MAX_BLOOD_CADMIUM_UG_L} µg/L · 1 µg/L = ${BLOOD_CADMIUM_UG_DL_PER_UG_L} µg/dL ≈ ${BLOOD_CADMIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`
          : unit === 'ug_dl'
            ? `有效范围：${MIN_BLOOD_CADMIUM_UG_DL}–${MAX_BLOOD_CADMIUM_UG_DL} µg/dL · 1 µg/dL = ${BLOOD_CADMIUM_UG_L_PER_UG_DL} µg/L ≈ ${BLOOD_CADMIUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L`
            : `有效范围：${MIN_BLOOD_CADMIUM_NMOL_L}–${MAX_BLOOD_CADMIUM_NMOL_L} nmol/L · 1 nmol/L = ${BLOOD_CADMIUM_UG_L_PER_NMOL} µg/L`,
      resultsTitle: '换算结果与常见参考区间定位',
      factorLabels: {
        ug_l: `nmol/L × ${BLOOD_CADMIUM_UG_L_PER_NMOL}`,
        ug_dl: `µg/L × ${BLOOD_CADMIUM_UG_DL_PER_UG_L}`,
        nmol_l: `1 µg/L ≈ ${BLOOD_CADMIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L`,
      },
      spectrumTitle: '全血镉参考刻度 (µg/L·分段刻度)',
      criticalWarningTitle:
        '血镉明显 / 显著升高提示 — 请排查暴露源并就医、切勿自行排镉',
      criticalWarningBody:
        '全血镉达到 ≥ 5.0 µg/L（尤其 ≥ 10.0 µg/L 或 ≥ 88.96 nmol/L）已接近或高于常见职业健康监护参考水平，请尽快就医评估肾功能与骨代谢情况，并立即排查及脱离暴露源（吸烟及二手烟、电镀/电池/冶炼/焊接等职业粉尘烟雾、镉污染稻米/贝类/动物内脏等食物）。严禁自行购买使用螯合排镉药物或偏方。',
      clinicalNoteTitle:
        '血镉反映近期暴露 vs 尿镉反映肾脏长期蓄积 · 镉主要伤肾与骨',
      clinicalNoteBody:
        '全血镉主要反映近期（数周至数月）的镉暴露，而尿镉更能反映镉在肾脏皮质中的长期蓄积负荷。慢性镉蓄积主要损伤肾小管与骨骼健康。不同实验室、年龄、吸烟情况与职业卫生标准的参考区间存在差异，结果仅供参考，不能替代医生判断。',
      bands: {
        non_smoker_typical: '非吸烟一般人群常见范围（< 1.0 µg/L）',
        mild_elevated: '轻度升高 / 常见吸烟者区间（1.0–4.99 µg/L）',
        occupational_watch: '明显升高 / 职业监护参考区（5.0–9.99 µg/L）',
        high_alert: '显著升高区间（≥ 10.0 µg/L）',
      } as Record<BloodCadmiumBand, string>,
      refSectionTitle:
        '全血镉常见参考区间提示与对照表（因实验室与人群而异）',
      refSectionSubtitle:
        '非吸烟一般人群血镉多低于约 1 µg/L（约 8.90 nmol/L），吸烟者通常明显更高，而职业接触限值采用独立评价口径。下表仅为常见参考分层，不同实验室、人群与职业标准差异较大，仅供参考，不能替代医生判断。',
      tableTitle: '全血镉（Cd）常见参考分层对照表',
      colCategory: '参考分层',
      colUgL: 'µg/L',
      colUgDl: 'µg/dL',
      colNmol: 'nmol/L',
      colNote: '临床与生活提示（仅供参考）',
      rowLabels: {
        non_smoker_typical: '非吸烟常见范围',
        mild_elevated: '轻度升高 / 吸烟者常见',
        occupational_watch: '职业监护参考区',
        high_alert: '显著升高区间',
      } as Record<BloodCadmiumBand, string>,
      rowNotes: {
        non_smoker_typical:
          '非吸烟一般人群常见背景水平（多低于约 1 µg/L）。仍建议避免二手烟及减少潜在饮食与环境镉接触。',
        mild_elevated:
          '高于非吸烟常见背景（1.0–4.99 µg/L）；吸烟者血镉常显著高于非吸烟者并落在此区间内，也可能与近期饮食或环境轻度暴露有关。',
        occupational_watch:
          '明显升高区间（5.0–9.99 µg/L），接近或达到部分职业卫生生物监测参考限值（约 5 µg/L 左右，具体因标准而异）。建议排查职业/吸烟/饮食来源并就医复查。',
        high_alert:
          '显著升高区间（≥ 10.0 µg/L）。须尽快排查并脱离暴露源（吸烟、职业暴露、污染食物），及时就医检查肾脏与骨骼相关指标，切勿自行排镉。',
      } as Record<BloodCadmiumBand, string>,
      formulaSectionTitle: '换算系数口径与临床注意事项',
      caveats: [
        {
          title: '基于镉原子量（Cd ≈ 112.41 g/mol）的换算口径',
          desc: `按镉原子量 ${CD_ATOMIC_WEIGHT} g/mol 计算：1 µg/L = ${BLOOD_CADMIUM_UG_DL_PER_UG_L} µg/dL = 1000/${CD_ATOMIC_WEIGHT} ≈ ${BLOOD_CADMIUM_NMOL_PER_UG_L.toFixed(2)} nmol/L（常用约 8.90 nmol/L），1 µg/dL = ${BLOOD_CADMIUM_UG_L_PER_UG_DL} µg/L ≈ ${BLOOD_CADMIUM_NMOL_PER_UG_DL.toFixed(2)} nmol/L；反向 1 nmol/L = ${BLOOD_CADMIUM_UG_L_PER_NMOL} µg/L = 0.011241 µg/dL。`,
        },
        {
          title: '非吸烟者 vs 吸烟者 · 职业接触限值口径不同',
          desc: '非吸烟一般人群血镉多低于约 1 µg/L，而烟草烟雾含镉量较高、吸烟者血镉往往明显升高；涉镉岗位适用专门的职业健康监护限值，与普通人群参考区间口径不同。',
        },
        {
          title: '血镉反映近期暴露 vs 尿镉反映肾脏长期蓄积 · 伤肾与骨',
          desc: '血镉主要反映近数周至数月的镉暴露水平，尿镉则更能反映肾脏长期蓄积负担。镉进入人体后排泄极慢，长期蓄积主要损害肾小管与骨骼矿化。',
        },
        {
          title: '升高须查暴露源并就医 · 切勿自行排镉 · 因机构而异',
          desc: '发现血镉升高应排查吸烟、职业粉尘烟雾与污染食物（如受污染谷物、贝类、动物内脏）并及时就医，切勿自行使用排镉螯合剂。参考区间因实验室与人群而异，仅供参考，不能替代医生判断。',
        },
      ],
      reportTitle: 'DevToolBox 全血镉单位换算报告',
      reportResultPrefix: '全血镉换算结果（Cd）',
      reportBandPrefix: '常见参考分层定位',
      reportBasisLine: `换算系数口径：镉原子量 Cd ≈ ${CD_ATOMIC_WEIGHT} g/mol，1 µg/L = 0.1 µg/dL ≈ 8.90 nmol/L（精确值 1000/${CD_ATOMIC_WEIGHT}）`,
      reportDisclaimer:
        '免责声明：参考区间因实验室与人群而异（非吸烟一般人群多低于约 1 µg/L、吸烟者明显更高，职业接触限值口径不同）。血镉反映近期暴露、尿镉更反映肾脏长期蓄积，镉主要伤肾与骨；升高须查暴露源（吸烟、职业、污染食物）并就医、不要自行排镉。仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的血镉单位。',
        empty_value: '请输入全血镉数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '全血镉数值必须大于 0。',
        value_out_of_range: `请输入有效全血镉范围：${MIN_BLOOD_CADMIUM_UG_L}–${MAX_BLOOD_CADMIUM_UG_L} µg/L（${MIN_BLOOD_CADMIUM_UG_DL}–${MAX_BLOOD_CADMIUM_UG_DL} µg/dL，${MIN_BLOOD_CADMIUM_NMOL_L}–${MAX_BLOOD_CADMIUM_NMOL_L} nmol/L）。`,
      } as Record<BloodCadmiumErrorCode, string>,
    }
  }, [language, unit])

  const handleUnitSwitch = (nextUnit: BloodCadmiumUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertBloodCadmium(parsed, unit, nextUnit)
      setValue(formatInputForUnit(converted, nextUnit))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: BloodCadmiumPreset) => {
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
      `  µg/L:   ${data.ugL.toFixed(2)} µg/L`,
      `  µg/dL:  ${data.ugDl.toFixed(3)} µg/dL`,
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
                {BLOOD_CADMIUM_UNIT_OPTIONS.map(opt => (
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
                htmlFor="blood-cadmium-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="blood-cadmium-value-input"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {BLOOD_CADMIUM_UNIT_OPTIONS.find(u => u.id === unit)?.label}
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
                      {data.ugL.toFixed(2)}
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
                      {data.ugDl.toFixed(3)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.ug_dl}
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
                      {data.ugL.toFixed(2)} µg/L ({data.ugDl.toFixed(3)} µg/dL ·{' '}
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
                {data.isHighAlert && (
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
                    <th className="py-2 pr-3 font-medium">{ui.colUgL}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colUgDl}</th>
                    <th className="py-2 pr-3 font-medium">{ui.colNmol}</th>
                    <th className="py-2 font-medium">{ui.colNote}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                  {BLOOD_CADMIUM_REFERENCE_RANGES.map(row => {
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
