import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  MAX_SELENIUM_UG_DL,
  MAX_SELENIUM_UG_L,
  MAX_SELENIUM_UMOL_L,
  MIN_SELENIUM_UG_DL,
  MIN_SELENIUM_UG_L,
  MIN_SELENIUM_UMOL_L,
  SELENIUM_ATOMIC_WEIGHT,
  SELENIUM_MARKED_LOW_MAX_UG_L,
  SELENIUM_MILD_HIGH_MAX_UG_L,
  SELENIUM_NORMAL_HIGH_UG_L,
  SELENIUM_NORMAL_LOW_UG_L,
  SELENIUM_REFERENCE_RANGES,
  SELENIUM_UG_DL_PER_UG_L,
  SELENIUM_UG_L_PER_UG_DL,
  SELENIUM_UG_L_PER_UMOL,
  SELENIUM_UMOL_PER_UG_DL,
  SELENIUM_UMOL_PER_UG_L,
  convertSelenium,
  parseAndCalculateSelenium,
  type SeleniumBand,
  type SeleniumErrorCode,
  type SeleniumUnit,
} from '../../lib/seleniumConverter'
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

interface SeleniumPreset {
  id:
    | 'normal_110ug_l'
    | 'normal_1_4umol'
    | 'normal_11ug_dl'
    | 'low_55ug_l'
    | 'marked_low_30ug_l'
    | 'mild_high_185ug_l'
  unit: SeleniumUnit
  value: string
}

const PRESETS: readonly SeleniumPreset[] = [
  { id: 'normal_110ug_l', unit: 'ug_l', value: '110' },
  { id: 'normal_1_4umol', unit: 'umol_l', value: '1.4' },
  { id: 'normal_11ug_dl', unit: 'ug_dl', value: '11' },
  { id: 'low_55ug_l', unit: 'ug_l', value: '55' },
  { id: 'marked_low_30ug_l', unit: 'ug_l', value: '30' },
  { id: 'mild_high_185ug_l', unit: 'ug_l', value: '185' },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAND_BADGE_COLORS: Record<SeleniumBand, string> = {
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
  band: SeleniumBand
  min: number
  max: number
  startPct: number
  widthPct: number
  color: string
  title: string
}

const SPECTRUM_MAX_DISPLAY_UG_L = 320

const SPECTRUM_SEGMENTS: readonly SpectrumSegment[] = [
  {
    band: 'marked_low',
    min: MIN_SELENIUM_UG_L,
    max: SELENIUM_MARKED_LOW_MAX_UG_L,
    startPct: 0,
    widthPct: 16,
    color: 'bg-indigo-500',
    title: '< 40 µg/L',
  },
  {
    band: 'low',
    min: SELENIUM_MARKED_LOW_MAX_UG_L,
    max: SELENIUM_NORMAL_LOW_UG_L,
    startPct: 16,
    widthPct: 14,
    color: 'bg-sky-400',
    title: '40 – 69.9 µg/L',
  },
  {
    band: 'normal',
    min: SELENIUM_NORMAL_LOW_UG_L,
    max: SELENIUM_NORMAL_HIGH_UG_L,
    startPct: 30,
    widthPct: 36,
    color: 'bg-emerald-500',
    title: '70 – 150 µg/L',
  },
  {
    band: 'mild_high',
    min: SELENIUM_NORMAL_HIGH_UG_L,
    max: SELENIUM_MILD_HIGH_MAX_UG_L,
    startPct: 66,
    widthPct: 18,
    color: 'bg-amber-400',
    title: '150.1 – 250 µg/L',
  },
  {
    band: 'marked_high',
    min: SELENIUM_MILD_HIGH_MAX_UG_L,
    max: SPECTRUM_MAX_DISPLAY_UG_L,
    startPct: 84,
    widthPct: 16,
    color: 'bg-rose-600',
    title: '> 250 µg/L',
  },
] as const

const SPECTRUM_TICKS: readonly { pct: number; label: string }[] = [
  { pct: 0, label: '1' },
  { pct: 16, label: '40' },
  { pct: 30, label: '70' },
  { pct: 66, label: '150' },
  { pct: 84, label: '250' },
  { pct: 100, label: '320+' },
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

const SELENIUM_UNIT_OPTIONS: readonly { id: SeleniumUnit; label: string }[] = [
  { id: 'ug_l', label: 'µg/L' },
  { id: 'ug_dl', label: 'µg/dL' },
  { id: 'umol_l', label: 'µmol/L' },
]

function formatInputForUnit(val: number, unit: SeleniumUnit): string {
  if (unit === 'ug_l') return val.toFixed(1)
  if (unit === 'ug_dl') return val.toFixed(2)
  return val.toFixed(3)
}

export default function SeleniumConverter() {
  const { language } = useI18n()

  const [unit, setUnit] = useState<SeleniumUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculateSelenium({ value, unit }),
    [value, unit]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const error = !result.ok && 'error' in result ? result.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle:
          'For Reference Only · Cannot Replace Medical Judgment · Reference Intervals Vary by Lab & Region',
        disclaimerBody:
          'Adult serum selenium (Se) reference intervals vary substantially by regional soil selenium, dietary intake, and laboratory method (commonly ~70–150 µg/L, 7.00–15.00 µg/dL, or 0.886–1.899 µmol/L). Serum selenium also drops during acute inflammation or infection as a negative acute-phase reactant. It cannot diagnose deficiency or excess alone; never self-supplement without medical supervision.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          normal_110ug_l: '110 µg/L (Typical)',
          normal_1_4umol: '1.4 µmol/L (Typical)',
          normal_11ug_dl: '11 µg/dL (Typical)',
          low_55ug_l: '55 µg/L (Low)',
          marked_low_30ug_l: '30 µg/L (Marked Low)',
          mild_high_185ug_l: '185 µg/L (Mild High)',
        } as Record<SeleniumPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle: 'Serum Selenium Converter (µg/L ↔ µg/dL ↔ µmol/L)',
        unitLabel: 'Serum Selenium Input Unit',
        inputLabel: 'Serum Selenium (Se) Value',
        inputHint:
          unit === 'ug_l'
            ? `Valid range: ${MIN_SELENIUM_UG_L}–${MAX_SELENIUM_UG_L} µg/L · 1 µg/L = ${SELENIUM_UG_DL_PER_UG_L} µg/dL ≈ ${SELENIUM_UMOL_PER_UG_L.toFixed(5)} µmol/L`
            : unit === 'ug_dl'
              ? `Valid range: ${MIN_SELENIUM_UG_DL}–${MAX_SELENIUM_UG_DL} µg/dL · 1 µg/dL = ${SELENIUM_UG_L_PER_UG_DL} µg/L ≈ ${SELENIUM_UMOL_PER_UG_DL.toFixed(4)} µmol/L`
              : `Valid range: ${MIN_SELENIUM_UMOL_L}–${MAX_SELENIUM_UMOL_L.toFixed(3)} µmol/L · 1 µmol/L = ${SELENIUM_UG_L_PER_UMOL} µg/L = ${(SELENIUM_UG_L_PER_UMOL * SELENIUM_UG_DL_PER_UG_L).toFixed(4)} µg/dL`,
        resultsTitle: 'Converted Values & Reference Tier',
        factorLabels: {
          ug_l: `µmol/L × ${SELENIUM_UG_L_PER_UMOL}`,
          ug_dl: `µg/L × ${SELENIUM_UG_DL_PER_UG_L}`,
          umol_l: `1 µg/L ≈ ${SELENIUM_UMOL_PER_UG_L.toFixed(5)} µmol/L`,
        },
        spectrumTitle: 'Reference Scale (µg/L, piecewise)',
        criticalWarningTitle: 'Markedly Abnormal Serum Selenium Alert',
        criticalWarningBody:
          'Markedly low levels (< 40 µg/L / < 0.507 µmol/L) may occur in severe dietary selenium deficiency, malabsorption, parenteral nutrition without trace elements, or severe systemic inflammation; markedly elevated levels (> 250 µg/L / > 3.166 µmol/L) may reflect excess supplementation, high-selenium regional intake, or sample contamination (chronic selenosis typically occurs at higher levels). Consult a physician before taking or adjusting supplements.',
        abnormalNoteTitle:
          'Regional Soil/Diet Variation & Acute Inflammation Caveat',
        abnormalNoteBody:
          'Serum selenium reflects recent intake and regional soil levels, and declines transiently during acute inflammation, infection, or trauma (negative acute-phase response alongside low albumin/CRP elevation). A single serum selenium value cannot confirm deficiency or toxicity on its own; supplementation must follow medical advice.',
        bands: {
          marked_low: 'Markedly Low Range (< 40.0 µg/L)',
          low: 'Low Range (40.0–69.9 µg/L)',
          normal: 'Common Adult Reference (70.0–150.0 µg/L)',
          mild_high: 'Mild–Moderate Elevation (150.1–250.0 µg/L)',
          marked_high: 'Marked Elevation Range (> 250.0 µg/L)',
        } as Record<SeleniumBand, string>,
        refSectionTitle: 'Common Adult Serum Selenium Reference Tiers & Table',
        refSectionSubtitle:
          'A commonly cited adult serum selenium range is ~70–150 µg/L (7.00–15.00 µg/dL, 0.886–1.899 µmol/L), though baseline levels differ considerably by region, diet, and lab assay. Always interpret against your laboratory report and physician guidance.',
        tableTitle: 'Adult Serum Selenium Reference & Tier Table',
        colCategory: 'Tier / Category',
        colUgL: 'µg/L',
        colUgDl: 'µg/dL',
        colUmol: 'µmol/L',
        colNote: 'Clinical Context (Reference Only)',
        rowLabels: {
          marked_low: 'Markedly Low Range',
          low: 'Low Range',
          normal: 'Common Adult Reference',
          mild_high: 'Mild–Moderate Elevation',
          marked_high: 'Marked Elevation Range',
        } as Record<SeleniumBand, string>,
        rowNotes: {
          marked_low:
            'Substantially below ~70 µg/L; seen in low-Se regions, malabsorption/parenteral nutrition deficiency, or marked acute inflammation. Cannot diagnose deficiency alone; consult a physician.',
          low: 'Below typical ~70 µg/L lower bound (may still overlap regional lower intervals); consider dietary intake and inflammatory markers (e.g., CRP) with a clinician.',
          normal:
            'Commonly cited adult reference interval (~70–150 µg/L, varies by geography and lab method). Adequate for selenoprotein/GPx activity in most populations.',
          mild_high:
            'Mild–moderate elevation; frequently observed with high-selenium diets (e.g., Brazil nuts/seafood), selenium-rich regions, or routine supplementation. Avoid unnecessary high-dose supplements.',
          marked_high:
            'Marked elevation (> 250 µg/L); assess supplement history, occupational/environmental exposure, or specimen contamination. Watch for selenosis symptoms if persistently very high and seek medical evaluation.',
        } as Record<SeleniumBand, string>,
        formulaSectionTitle: 'Conversion Basis & Clinical Caveats',
        caveats: [
          {
            title: 'Atomic-Weight Conversion Basis (Se = 78.971 g/mol)',
            desc: `Calculated from elemental selenium atomic weight (${SELENIUM_ATOMIC_WEIGHT} g/mol): 1 µg/L = 1/${SELENIUM_ATOMIC_WEIGHT} ≈ ${SELENIUM_UMOL_PER_UG_L.toFixed(5)} µmol/L (≈ 0.01266 µmol/L), 1 µg/dL = ${SELENIUM_UG_L_PER_UG_DL} µg/L ≈ ${SELENIUM_UMOL_PER_UG_DL.toFixed(4)} µmol/L (≈ 0.1266 µmol/L); conversely 1 µmol/L = ${SELENIUM_UG_L_PER_UMOL} µg/L = ${(SELENIUM_UG_L_PER_UMOL * SELENIUM_UG_DL_PER_UG_L).toFixed(4)} µg/dL.`,
          },
          {
            title: 'Strong Influence of Regional Soil & Diet',
            desc: 'Food selenium content tracks local soil selenium closely, causing wide geographic differences in healthy population baselines. Reference intervals established in one country or region may not apply directly elsewhere.',
          },
          {
            title: 'Drops During Acute Inflammation (Negative Acute-Phase)',
            desc: 'Like zinc and iron, serum selenium redistributes and falls during acute inflammation, infection, or major surgery (primarily via reduced selenoprotein P). Co-evaluating CRP/albumin helps prevent misdiagnosing inflammation as true deficiency.',
          },
          {
            title: 'Lab Ranges Vary · Supplement Under Medical Advice',
            desc: 'Selenium has a relatively narrow margin between adequate and excessive intake. Reference intervals differ by lab (~70–150 µg/L guide); this tool is for reference only, cannot diagnose deficiency/excess alone, and cannot replace medical judgment.',
          },
        ],
        reportTitle: 'DevToolBox Serum Selenium Conversion Report',
        reportResultPrefix: 'Converted Serum Selenium (Se)',
        reportBandPrefix: 'Reference Tier',
        reportBasisLine: `Conversion Basis: Se = ${SELENIUM_ATOMIC_WEIGHT} g/mol, 1 µg/L ≈ 0.01266 µmol/L, 1 µg/dL = 10 µg/L ≈ 0.1266 µmol/L`,
        reportDisclaimer:
          'Disclaimer: Serum selenium varies by regional soil/diet and drops in acute inflammation; cannot diagnose deficiency or excess alone, and supplementation requires medical advice. Lab ranges vary; for reference only, cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported serum selenium unit.',
          empty_value: 'Please enter a serum selenium value.',
          invalid_value: 'Please enter a valid numeric serum selenium value.',
          non_positive_value: 'Serum selenium value must be greater than 0.',
          value_out_of_range: `Serum selenium must be between ${MIN_SELENIUM_UG_L}–${MAX_SELENIUM_UG_L} µg/L (${MIN_SELENIUM_UG_DL}–${MAX_SELENIUM_UG_DL} µg/dL, ${MIN_SELENIUM_UMOL_L}–${MAX_SELENIUM_UMOL_L.toFixed(3)} µmol/L).`,
        } as Record<SeleniumErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の診断に代わるものではありません・基準範囲は地域と検査機関により異なります',
        disclaimerBody:
          '成人の血清セレン（Se）の基準範囲は地域の土壌セレン量・食事摂取・測定法により大きく異なります（目安として約 70–150 µg/L、7.00–15.00 µg/dL、0.886–1.899 µmol/L）。また急性炎症時に低下する性質があり、単独で欠乏や過剰を確定診断することはできません。補充は必ず医師の指示に従ってください。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          normal_110ug_l: '110 µg/L（標準例）',
          normal_1_4umol: '1.4 µmol/L（標準例）',
          normal_11ug_dl: '11 µg/dL（標準例）',
          low_55ug_l: '55 µg/L（低値例）',
          marked_low_30ug_l: '30 µg/L（著明低値）',
          mild_high_185ug_l: '185 µg/L（軽度高値例）',
        } as Record<SeleniumPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle: '血清セレン 単位換算（µg/L ↔ µg/dL ↔ µmol/L）',
        unitLabel: '血清セレン 入力単位',
        inputLabel: '血清セレン（Se）実測値',
        inputHint:
          unit === 'ug_l'
            ? `有効範囲: ${MIN_SELENIUM_UG_L}–${MAX_SELENIUM_UG_L} µg/L · 1 µg/L = ${SELENIUM_UG_DL_PER_UG_L} µg/dL ≈ ${SELENIUM_UMOL_PER_UG_L.toFixed(5)} µmol/L`
            : unit === 'ug_dl'
              ? `有効範囲: ${MIN_SELENIUM_UG_DL}–${MAX_SELENIUM_UG_DL} µg/dL · 1 µg/dL = ${SELENIUM_UG_L_PER_UG_DL} µg/L ≈ ${SELENIUM_UMOL_PER_UG_DL.toFixed(4)} µmol/L`
              : `有効範囲: ${MIN_SELENIUM_UMOL_L}–${MAX_SELENIUM_UMOL_L.toFixed(3)} µmol/L · 1 µmol/L = ${SELENIUM_UG_L_PER_UMOL} µg/L = ${(SELENIUM_UG_L_PER_UMOL * SELENIUM_UG_DL_PER_UG_L).toFixed(4)} µg/dL`,
        resultsTitle: '換算結果と参考区分',
        factorLabels: {
          ug_l: `µmol/L × ${SELENIUM_UG_L_PER_UMOL}`,
          ug_dl: `µg/L × ${SELENIUM_UG_DL_PER_UG_L}`,
          umol_l: `1 µg/L ≈ ${SELENIUM_UMOL_PER_UG_L.toFixed(5)} µmol/L`,
        },
        spectrumTitle: '参考スケール (µg/L・区間分割)',
        criticalWarningTitle: '著明な血清セレン異常に関する注意',
        criticalWarningBody:
          '著明な低値（< 40 µg/L / < 0.507 µmol/L）はセレン摂取不足・吸収障害・中心静脈栄養下での補充不足や強い急性炎症などでみられ、著明な高値（> 250 µg/L / > 3.166 µmol/L）はサプリメント過剰摂取、高セレン地域の食事、検体汚染などを反映することがあります。自己判断での補充・増量は避け、医師にご相談ください。',
        abnormalNoteTitle: '地域差・食事影響および急性炎症による低下の注意点',
        abnormalNoteBody:
          '血清セレンは地域の土壌・食事の影響を強く受けるほか、急性炎症・感染症時にはセレノプロテイン P の低下等に伴い一時的に低値となります。単独値で欠乏症や過剰症を診断することはできず、補充の要否は医師とご相談ください。',
        bands: {
          marked_low: '著明低値域（< 40.0 µg/L）',
          low: '低値域（40.0–69.9 µg/L）',
          normal: '一般的な成人参考範囲内（70.0–150.0 µg/L）',
          mild_high: '軽〜中等度高値域（150.1–250.0 µg/L）',
          marked_high: '著明高値域（> 250.0 µg/L）',
        } as Record<SeleniumBand, string>,
        refSectionTitle: '成人 血清セレンの一般的な参考範囲と区分',
        refSectionSubtitle:
          '一般的な成人参考範囲の目安は約 70–150 µg/L（7.00–15.00 µg/dL、0.886–1.899 µmol/L）ですが、地域・食習慣・検査機関により異なります。必ず検査報告書の基準値と医師の説明をご確認ください。',
        tableTitle: '成人 血清セレン 参考範囲・区分対照表',
        colCategory: '参考区分',
        colUgL: 'µg/L',
        colUgDl: 'µg/dL',
        colUmol: 'µmol/L',
        colNote: '補足説明（参考用）',
        rowLabels: {
          marked_low: '著明低値域',
          low: '低値域',
          normal: '成人 一般参考範囲',
          mild_high: '軽〜中等度高値域',
          marked_high: '著明高値域',
        } as Record<SeleniumBand, string>,
        rowNotes: {
          marked_low:
            '下限を大きく下回る区分です。低セレン地域・吸収不良・栄養管理上の不足、または強い急性炎症の影響などが考慮されます。単独で診断はできません。',
          low: '一般的な下限（約 70 µg/L）より低値です。地域差や食事摂取状況、CRP などの炎症所見とあわせて評価します。',
          normal:
            '成人の一般的な参考範囲（約 70.0–150.0 µg/L、地域・検査法差あり）。多くの成人でセレノプロテイン活性維持に十分とされる目安帯です。',
          mild_high:
            '軽〜中等度の高値域です。セレンを多く含む食品（ブラジルナッツ・魚介類等）やサプリメント摂取、高セレン地域でみられることがあります。不要な高用量摂取は控えてください。',
          marked_high:
            '著明な高値域（> 250 µg/L）です。サプリメント摂取歴、環境・職業曝露、検体汚染などを確認し、持続する高値や症状がある場合は医師へご相談ください。',
        } as Record<SeleniumBand, string>,
        formulaSectionTitle: '換算係数口径と臨床上の注意点',
        caveats: [
          {
            title: 'セレン原子量（Se = 78.971 g/mol）に基づく換算口径',
            desc: `セレン原子量 ${SELENIUM_ATOMIC_WEIGHT} g/mol より、1 µg/L = 1/${SELENIUM_ATOMIC_WEIGHT} ≈ ${SELENIUM_UMOL_PER_UG_L.toFixed(5)} µmol/L（≈ 0.01266 µmol/L）、1 µg/dL = ${SELENIUM_UG_L_PER_UG_DL} µg/L ≈ ${SELENIUM_UMOL_PER_UG_DL.toFixed(4)} µmol/L（≈ 0.1266 µmol/L）、逆に 1 µmol/L = ${SELENIUM_UG_L_PER_UMOL} µg/L = ${(SELENIUM_UG_L_PER_UMOL * SELENIUM_UG_DL_PER_UG_L).toFixed(4)} µg/dL となります。`,
          },
          {
            title: '地域の土壌・食事摂取による大きな影響',
            desc: '食品中のセレン含有量は土壌環境に大きく左右されるため、健常集団の血中セレン濃度にも顕著な地域差があります。他地域・他施設の基準範囲をそのまま当てはめないよう注意が必要です。',
          },
          {
            title: '急性炎症時の低下（陰性急性期反応）',
            desc: '血清セレンは感染症・外傷・術後などの急性炎症時に低下します（主にセレノプロテイン P の減少を反映）。CRP やアルブミン等と併用評価しないと真の欠乏と誤認するおそれがあります。',
          },
          {
            title: '基準範囲は検査機関により異なる・補充は医師の指示で',
            desc: 'セレンは適正量と過剰量の幅が比較的狭い微量元素です。基準範囲は検査機関により異なり（成人目安約 70–150 µg/L）、本ツールの結果は参考情報であり医師の判断に代わるものではありません。',
          },
        ],
        reportTitle: 'DevToolBox 血清セレン単位換算レポート',
        reportResultPrefix: '換算結果（血清セレン Se）',
        reportBandPrefix: '参考区分',
        reportBasisLine: `換算係数口径: Se = ${SELENIUM_ATOMIC_WEIGHT} g/mol、1 µg/L ≈ 0.01266 µmol/L、1 µg/dL = 10 µg/L ≈ 0.1266 µmol/L`,
        reportDisclaimer:
          '免責事項: 血清セレンは地域土壌・食事の影響が大きく、急性炎症時にも低下するため単独で欠乏・過剰を診断できません。補充は医師の指示に従ってください。基準範囲は検査機関により異なり、医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応の血清セレン単位です。',
          empty_value: '血清セレンの値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_SELENIUM_UG_L}–${MAX_SELENIUM_UG_L} µg/L（${MIN_SELENIUM_UG_DL}–${MAX_SELENIUM_UG_DL} µg/dL、${MIN_SELENIUM_UMOL_L}–${MAX_SELENIUM_UMOL_L.toFixed(3)} µmol/L）です。`,
        } as Record<SeleniumErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 参考区间因地区与实验室而异',
      disclaimerBody:
        '成人血清硒（Se）参考区间受地区土壤硒含量、饮食结构及检测方法影响显著（常见约为 70–150 µg/L，即 7.00–15.00 µg/dL 或 0.886–1.899 µmol/L）。血清硒在急性炎症/感染期会反应性下降，不能单独确诊硒缺乏或过量；如需补硒或调整营养方案，须遵医嘱。',
      presetsLabel: '快捷预设',
      presetNames: {
        normal_110ug_l: '110 µg/L（常见正常）',
        normal_1_4umol: '1.4 µmol/L（常见正常）',
        normal_11ug_dl: '11 µg/dL（常见正常）',
        low_55ug_l: '55 µg/L（偏低示例）',
        marked_low_30ug_l: '30 µg/L（显著偏低）',
        mild_high_185ug_l: '185 µg/L（轻度偏高）',
      } as Record<SeleniumPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle: '血清硒三单位双向换算（µg/L ↔ µg/dL ↔ µmol/L）',
      unitLabel: '血清硒输入单位',
      inputLabel: '血清硒（Se）实测值',
      inputHint:
        unit === 'ug_l'
          ? `有效范围：${MIN_SELENIUM_UG_L}–${MAX_SELENIUM_UG_L} µg/L · 1 µg/L = ${SELENIUM_UG_DL_PER_UG_L} µg/dL ≈ ${SELENIUM_UMOL_PER_UG_L.toFixed(5)} µmol/L`
          : unit === 'ug_dl'
            ? `有效范围：${MIN_SELENIUM_UG_DL}–${MAX_SELENIUM_UG_DL} µg/dL · 1 µg/dL = ${SELENIUM_UG_L_PER_UG_DL} µg/L ≈ ${SELENIUM_UMOL_PER_UG_DL.toFixed(4)} µmol/L`
            : `有效范围：${MIN_SELENIUM_UMOL_L}–${MAX_SELENIUM_UMOL_L.toFixed(3)} µmol/L · 1 µmol/L = ${SELENIUM_UG_L_PER_UMOL} µg/L = ${(SELENIUM_UG_L_PER_UMOL * SELENIUM_UG_DL_PER_UG_L).toFixed(4)} µg/dL`,
      resultsTitle: '换算结果与参考区间定位',
      factorLabels: {
        ug_l: `µmol/L × ${SELENIUM_UG_L_PER_UMOL}`,
        ug_dl: `µg/L × ${SELENIUM_UG_DL_PER_UG_L}`,
        umol_l: `1 µg/L ≈ ${SELENIUM_UMOL_PER_UG_L.toFixed(5)} µmol/L`,
      },
      spectrumTitle: '参考刻度 (µg/L·分段刻度)',
      criticalWarningTitle: '显著异常血清硒提示',
      criticalWarningBody:
        '显著偏低（< 40 µg/L 或 < 0.507 µmol/L）可见于低硒地区饮食不足、消化吸收不良、长期肠外营养未充分补硒，或严重急性炎症反应；显著偏高（> 250 µg/L 或 > 3.166 µmol/L）多见于过量服用含硒补充剂、高硒饮食地区或采样污染（慢性硒中毒通常发生在更高水平）。切勿自行盲目补硒，请咨询医生。',
      abnormalNoteTitle: '地区饮食差异与急性炎症影响提示',
      abnormalNoteBody:
        '血清硒水平受当地土壤含硒量与近期饮食摄入影响很大，且在急性炎症、感染或创伤期会出现一过性下降（负急性时相反应）。单项血清硒结果不能单独确诊硒缺乏或硒过量，补硒方案须遵医嘱。',
      bands: {
        marked_low: '显著偏低参考区间（< 40.0 µg/L）',
        low: '偏低参考区间（40.0–69.9 µg/L）',
        normal: '成人常见参考区间（70.0–150.0 µg/L）',
        mild_high: '轻中度偏高参考区间（150.1–250.0 µg/L）',
        marked_high: '显著偏高参考区间（> 250.0 µg/L）',
      } as Record<SeleniumBand, string>,
      refSectionTitle: '成人血清硒常见参考区间分级与对照表',
      refSectionSubtitle:
        '成人常见血清硒参考区间约为 70–150 µg/L（7.00–15.00 µg/dL，0.886–1.899 µmol/L），因地区饮食习惯与各医院实验室检测方法而异，请以化验单参考区间为准并咨询医生。',
      tableTitle: '成人血清硒常见参考分级对照表',
      colCategory: '参考分级',
      colUgL: 'µg/L',
      colUgDl: 'µg/dL',
      colUmol: 'µmol/L',
      colNote: '临床提示（仅供参考）',
      rowLabels: {
        marked_low: '显著偏低区间',
        low: '偏低区间',
        normal: '成人常见正常区间',
        mild_high: '轻中度偏高区间',
        marked_high: '显著偏高区间',
      } as Record<SeleniumBand, string>,
      rowNotes: {
        marked_low:
          '明显低于常规下限，可见于低硒地区摄入不足、吸收障碍/肠外营养未补硒或重度急性炎症反应；不能单独确诊，须结合临床由医生评估。',
        low: '低于常见参考下限（约 70 µg/L），部分地区人群基线可能略低；须结合饮食背景、CRP 等炎症指标综合判断，勿自行大剂量补硒。',
        normal:
          '成人常见参考区间（约 70.0–150.0 µg/L，因地区饮食与实验室而异），通常可满足体内含硒酶正常活性需求。',
        mild_high:
          '轻中度偏高，常见于食用富含硒食物（如巴西坚果、海产品）、高硒地区居住或日常补充剂摄入；建议评估补充剂剂量避免长期超量。',
        marked_high:
          '显著升高区间（> 250 µg/L），常见于高剂量含硒补充剂过量、高硒环境/职业暴露或标本污染；如持续偏高或伴不适症状请及时就医。',
      } as Record<SeleniumBand, string>,
      formulaSectionTitle: '换算系数口径与临床注意事项',
      caveats: [
        {
          title: '基于硒原子量（Se = 78.971 g/mol）的换算口径',
          desc: `按元素硒标准原子量 ${SELENIUM_ATOMIC_WEIGHT} g/mol 计算：1 µg/L = 1/${SELENIUM_ATOMIC_WEIGHT} ≈ ${SELENIUM_UMOL_PER_UG_L.toFixed(5)} µmol/L（常用约 0.01266 µmol/L），1 µg/dL = ${SELENIUM_UG_L_PER_UG_DL} µg/L ≈ ${SELENIUM_UMOL_PER_UG_DL.toFixed(4)} µmol/L（常用约 0.1266 µmol/L）；反向 1 µmol/L = ${SELENIUM_UG_L_PER_UMOL} µg/L = ${(SELENIUM_UG_L_PER_UMOL * SELENIUM_UG_DL_PER_UG_L).toFixed(4)} µg/dL。`,
        },
        {
          title: '受地区土壤与饮食摄入影响显著',
          desc: '不同地区土壤含硒量差异悬殊，直接影响农作物与食物链中的硒含量，因此不同国家与地区健康人群的血清硒基线参考值差异较大，不宜跨地区机械套用单一阈值。',
        },
        {
          title: '急性炎症时下降 · 不能单独确诊缺乏或过量',
          desc: '与血清铁、血清锌类似，急性炎症、感染或手术应激时肝脏合成硒蛋白 P 减少，血清硒会反应性下降；因此需结合 CRP、白蛋白与病史解读，单项结果不能单独确诊硒缺乏或过量。',
        },
        {
          title: '参考区间因实验室而异 · 补充须遵医嘱',
          desc: '硒的生理需要量与过量中毒剂量之间安全窗口较窄。各实验室参考区间存在差异（常见约 70–150 µg/L），本工具仅供参考，不能替代医生判断，切勿自行大剂量补硒。',
        },
      ],
      reportTitle: 'DevToolBox 血清硒单位换算报告',
      reportResultPrefix: '血清硒换算结果（Se）',
      reportBandPrefix: '参考区间定位',
      reportBasisLine: `换算系数口径：硒原子量 Se = ${SELENIUM_ATOMIC_WEIGHT} g/mol，1 µg/L ≈ 0.01266 µmol/L，1 µg/dL = 10 µg/L ≈ 0.1266 µmol/L`,
      reportDisclaimer:
        '免责声明：血清硒受地区土壤/饮食摄入影响大，急性炎症时会下降，不能单独确诊硒缺乏或过量，补充须遵医嘱；参考区间因实验室而异，仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的血清硒单位。',
        empty_value: '请输入血清硒数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '血清硒数值必须大于 0。',
        value_out_of_range: `请输入有效血清硒范围：${MIN_SELENIUM_UG_L}–${MAX_SELENIUM_UG_L} µg/L（${MIN_SELENIUM_UG_DL}–${MAX_SELENIUM_UG_DL} µg/dL，${MIN_SELENIUM_UMOL_L}–${MAX_SELENIUM_UMOL_L.toFixed(3)} µmol/L）。`,
      } as Record<SeleniumErrorCode, string>,
    }
  }, [language, unit])

  const handleUnitSwitch = (nextUnit: SeleniumUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertSelenium(parsed, unit, nextUnit)
      setValue(formatInputForUnit(converted, nextUnit))
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: SeleniumPreset) => {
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
                {SELENIUM_UNIT_OPTIONS.map(opt => (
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
                htmlFor="selenium-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="selenium-value-input"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {SELENIUM_UNIT_OPTIONS.find(u => u.id === unit)?.label}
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
                      {data.ugL.toFixed(1)} µg/L ({data.ugDl.toFixed(2)}{' '}
                      µg/dL · {data.umolL.toFixed(3)} µmol/L)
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
                  {SELENIUM_REFERENCE_RANGES.map(row => {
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
