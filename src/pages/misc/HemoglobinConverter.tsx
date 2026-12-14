import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  FEMALE_REFERENCE_RANGES,
  HEMOGLOBIN_G_L_PER_G_DL,
  HEMOGLOBIN_MMOL_L_PER_G_DL,
  MALE_REFERENCE_RANGES,
  MAX_HEMOGLOBIN_G_DL,
  MAX_HEMOGLOBIN_G_L,
  MAX_HEMOGLOBIN_MMOL_L,
  MIN_HEMOGLOBIN_G_DL,
  MIN_HEMOGLOBIN_G_L,
  MIN_HEMOGLOBIN_MMOL_L,
  convertHemoglobin,
  parseAndCalculateHemoglobin,
  type HemoglobinBand,
  type HemoglobinErrorCode,
  type HemoglobinReferenceRow,
  type HemoglobinSex,
  type HemoglobinUnit,
} from '../../lib/hemoglobinConverter'
import {
  Activity,
  AlertCircle,
  Calculator,
  Droplets,
  Info,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react'

interface HemoglobinPreset {
  id: 'normal_male' | 'normal_female' | 'mild_anemia' | 'moderate_anemia' | 'mmol_example'
  sex: HemoglobinSex
  unit: HemoglobinUnit
  value: string
}

const PRESETS: readonly HemoglobinPreset[] = [
  { id: 'normal_male', sex: 'male', unit: 'g_dl', value: '14.5' },
  { id: 'normal_female', sex: 'female', unit: 'g_l', value: '130' },
  { id: 'mild_anemia', sex: 'female', unit: 'g_dl', value: '11.4' },
  { id: 'moderate_anemia', sex: 'male', unit: 'g_l', value: '95' },
  { id: 'mmol_example', sex: 'male', unit: 'mmol_l', value: '9.0' },
] as const

const DEFAULT_PRESET = PRESETS[0]

const BAND_BADGE_COLORS: Record<HemoglobinBand, string> = {
  severe_anemia:
    'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900/40 dark:text-rose-300 dark:border-rose-800',
  moderate_anemia:
    'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/40 dark:text-orange-300 dark:border-orange-800',
  mild_anemia:
    'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800',
  normal:
    'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800',
  elevated:
    'bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-900/40 dark:text-sky-300 dark:border-sky-800',
}

interface SpectrumSpec {
  minGL: number
  maxGL: number
  segments: readonly { pct: number; color: string; title: string }[]
  ticks: readonly { pct: number; label: string }[]
}

const SPECTRUM_SPECS: Record<HemoglobinSex, SpectrumSpec> = {
  male: {
    minGL: 40,
    maxGL: 200,
    segments: [
      { pct: 25.0, color: 'bg-rose-500', title: '< 80 g/L' },
      { pct: 18.75, color: 'bg-orange-400', title: '80 – 109 g/L' },
      { pct: 12.5, color: 'bg-amber-400', title: '110 – 129 g/L' },
      { pct: 28.125, color: 'bg-emerald-500', title: '130 – 175 g/L' },
      { pct: 15.625, color: 'bg-sky-400', title: '> 175 g/L' },
    ],
    ticks: [
      { pct: 0, label: '40-' },
      { pct: 25.0, label: '80' },
      { pct: 43.75, label: '110' },
      { pct: 56.25, label: '130' },
      { pct: 84.375, label: '175' },
      { pct: 100, label: '200+' },
    ],
  },
  female: {
    minGL: 40,
    maxGL: 200,
    segments: [
      { pct: 25.0, color: 'bg-rose-500', title: '< 80 g/L' },
      { pct: 18.75, color: 'bg-orange-400', title: '80 – 109 g/L' },
      { pct: 6.25, color: 'bg-amber-400', title: '110 – 119 g/L' },
      { pct: 25.0, color: 'bg-emerald-500', title: '120 – 160 g/L' },
      { pct: 25.0, color: 'bg-sky-400', title: '> 160 g/L' },
    ],
    ticks: [
      { pct: 0, label: '40-' },
      { pct: 25.0, label: '80' },
      { pct: 43.75, label: '110' },
      { pct: 50.0, label: '120' },
      { pct: 75.0, label: '160' },
      { pct: 100, label: '200+' },
    ],
  },
}

const UNIT_OPTIONS: readonly { id: HemoglobinUnit; label: string }[] = [
  { id: 'g_dl', label: 'g/dL' },
  { id: 'g_l', label: 'g/L' },
  { id: 'mmol_l', label: 'mmol/L' },
]

export default function HemoglobinConverter() {
  const { language } = useI18n()

  const [sex, setSex] = useState<HemoglobinSex>(DEFAULT_PRESET.sex)
  const [unit, setUnit] = useState<HemoglobinUnit>(DEFAULT_PRESET.unit)
  const [value, setValue] = useState<string>(DEFAULT_PRESET.value)

  const result = useMemo(
    () => parseAndCalculateHemoglobin({ value, unit, sex }),
    [value, unit, sex]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const error = !result.ok && 'error' in result ? result.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle:
          'For Reference Only · Cannot Replace Medical Judgment · Lab, Altitude & Individual Factors Apply',
        disclaimerBody:
          'Hemoglobin reference intervals and rough anemia grades (sea-level non-pregnant adult WHO reference) vary significantly by laboratory, assay method, altitude of residence, age, pregnancy status, hydration, and smoking habits. This tool is for unit conversion and educational reference only—never use it to self-diagnose or adjust treatment without a physician evaluation.',
        presetsLabel: 'Quick Presets',
        presetNames: {
          normal_male: '14.5 g/dL (Male Normal)',
          normal_female: '130 g/L (Female Normal)',
          mild_anemia: '11.4 g/dL (Mild Anemia)',
          moderate_anemia: '95 g/L (Moderate Anemia)',
          mmol_example: '9.0 mmol/L',
        } as Record<HemoglobinPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        converterTitle: 'Hemoglobin Converter (g/dL ↔ g/L ↔ mmol/L)',
        sexLabel: 'Reference Sex (Non-pregnant Adult, Sea Level)',
        sexNames: {
          male: 'Adult Male',
          female: 'Adult Female',
        } as Record<HemoglobinSex, string>,
        unitLabel: 'Input Unit',
        inputLabel: 'Hemoglobin Value (Hb / HGB)',
        inputHint:
          unit === 'g_dl'
            ? `Valid range: ${MIN_HEMOGLOBIN_G_DL}–${MAX_HEMOGLOBIN_G_DL} g/dL · 1 g/dL = ${HEMOGLOBIN_G_L_PER_G_DL} g/L ≈ ${HEMOGLOBIN_MMOL_L_PER_G_DL} mmol/L`
            : unit === 'g_l'
              ? `Valid range: ${MIN_HEMOGLOBIN_G_L}–${MAX_HEMOGLOBIN_G_L} g/L · 10 g/L = 1 g/dL ≈ ${HEMOGLOBIN_MMOL_L_PER_G_DL} mmol/L`
              : `Valid range: ${MIN_HEMOGLOBIN_MMOL_L}–${MAX_HEMOGLOBIN_MMOL_L} mmol/L · Hb monomer (Fe-equiv.) basis: 1 g/dL ≈ ${HEMOGLOBIN_MMOL_L_PER_G_DL} mmol/L`,
        resultsTitle: 'Converted Values & Rough Reference Tier',
        roundedIntLabel: 'Rounded Int',
        factorLabels: {
          g_dl: 'g/L ÷ 10 · mmol/L ÷ 0.6206',
          g_l: `g/dL × ${HEMOGLOBIN_G_L_PER_G_DL}`,
          mmol_l: `g/dL × ${HEMOGLOBIN_MMOL_L_PER_G_DL} (monomer)`,
        },
        spectrumTitle: 'Reference Scale (g/L)',
        bands: {
          severe_anemia: 'Severe Anemia Range',
          moderate_anemia: 'Moderate Anemia Range',
          mild_anemia: 'Mild Anemia Range',
          normal: 'Within Typical Reference',
          elevated: 'Above Typical Reference',
        } as Record<HemoglobinBand, string>,
        refSectionTitle: 'Adult Reference Intervals & Rough Anemia Grading (Sea Level)',
        refSectionSubtitle:
          'WHO sea-level thresholds for non-pregnant adults are shown below (some Chinese clinical labs also list 120–160 g/L for adult males and 110–150 g/L or 115–150 g/L for adult females). Reference intervals vary by lab, altitude, age, and individual—always follow your lab report and doctor.',
        tableTitles: {
          male: 'Adult Male (Non-pregnant Adult Reference)',
          female: 'Adult Female (Non-pregnant, Sea Level)',
        },
        colCategory: 'Tier',
        colGDl: 'g/dL',
        colGL: 'g/L',
        colMmolL: 'mmol/L',
        rowLabels: {
          male_severe: 'Severe Anemia',
          male_moderate: 'Moderate Anemia',
          male_mild: 'Mild Anemia',
          male_normal: 'Typical Normal Range',
          male_elevated: 'Above Typical Upper Limit',
          female_severe: 'Severe Anemia',
          female_moderate: 'Moderate Anemia',
          female_mild: 'Mild Anemia',
          female_normal: 'Typical Normal Range',
          female_elevated: 'Above Typical Upper Limit',
        } as Record<string, string>,
        formulaSectionTitle: 'Conversion Factors & Clinical Caveats',
        caveats: [
          {
            title: 'mmol/L Factor Convention (Hb Monomer / Fe-Equivalent)',
            desc: `Clinical hematology reports in mmol/L use the hemoglobin monomer (1/4 of the tetramer, MW ≈ 16,114.5 g/mol; Fe-equivalent basis), giving 1 g/dL = 10 g/L ≈ ${HEMOGLOBIN_MMOL_L_PER_G_DL} mmol/L (and 1 mmol/L ≈ 1.6113 g/dL = 16.113 g/L). Using the tetramer MW (~64,458 g/mol) would be 4× smaller and is not the standard clinical lab unit.`,
          },
          {
            title: 'Altitude & Physiological Variation',
            desc: 'People living at high altitudes adapt with higher hemoglobin levels; WHO recommends upward cut-off adjustments starting above 1,000 m elevation. Pregnancy (hemodilution), age, sex, and intense endurance training also shift normal reference intervals.',
          },
          {
            title: 'Hydration, Smoking & Timing',
            desc: 'Dehydration can falsely elevate hemoglobin concentration, while overhydration lowers it. Chronic smoking increases carboxyhemoglobin and raises measured hemoglobin. Always interpret results alongside MCV, MCH, ferritin, and reticulocyte counts.',
          },
          {
            title: 'Lab Standards Differ Worldwide',
            desc: 'Different countries and analyzers adopt slightly different reference bounds (e.g., 130–175 g/L vs. 120–160 g/L in adult males; 120–160 g/L vs. 115–150 g/L in adult females). Always use the reference interval printed on your laboratory report.',
          },
        ],
        reportTitle: 'DevToolBox Hemoglobin Unit Conversion Report',
        reportSexPrefix: 'Reference Sex',
        reportBandPrefix: 'Rough Tier',
        reportDisclaimer:
          'Disclaimer: Reference intervals and anemia grading vary by lab, altitude, pregnancy status, and individual. mmol/L uses Hb monomer (Fe-equivalent, 1 g/dL ≈ 0.6206 mmol/L). For reference only; cannot replace medical judgment.',
        errors: {
          invalid_unit: 'Unsupported hemoglobin unit.',
          invalid_sex: 'Unsupported reference sex option.',
          empty_value: 'Please enter a hemoglobin value.',
          invalid_value: 'Please enter a valid numeric value.',
          non_positive_value: 'Value must be greater than 0.',
          value_out_of_range: `Value must be between ${MIN_HEMOGLOBIN_G_DL}–${MAX_HEMOGLOBIN_G_DL} g/dL (${MIN_HEMOGLOBIN_G_L}–${MAX_HEMOGLOBIN_G_L} g/L or ${MIN_HEMOGLOBIN_MMOL_L}–${MAX_HEMOGLOBIN_MMOL_L} mmol/L).`,
        } as Record<HemoglobinErrorCode, string>,
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle:
          '参考用ツール・医師の判断に代わるものではありません・検査機関や標高により基準値は異なります',
        disclaimerBody:
          'ヘモグロビン（Hb）の基準範囲や貧血の目安区分（WHO 平地・非妊娠成人の参考基準）は、検査機関・測定法・居住地の標高・年齢・妊娠の有無・脱水や喫煙習慣などにより大きく異なります。本ツールは単位換算および教育・参考用であり、自己判断による診断や治療変更には使用せず、必ず医師にご相談ください。',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          normal_male: '14.5 g/dL（男性基準例）',
          normal_female: '130 g/L（女性基準例）',
          mild_anemia: '11.4 g/dL（軽度貧血例）',
          moderate_anemia: '95 g/L（中等度貧血例）',
          mmol_example: '9.0 mmol/L',
        } as Record<HemoglobinPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        converterTitle: 'ヘモグロビン 単位換算（g/dL ↔ g/L ↔ mmol/L）',
        sexLabel: '参考性別区分（非妊娠成人・平地目安）',
        sexNames: {
          male: '成人男性',
          female: '成人女性',
        } as Record<HemoglobinSex, string>,
        unitLabel: '入力単位',
        inputLabel: 'ヘモグロビン値（Hb / HGB）',
        inputHint:
          unit === 'g_dl'
            ? `有効範囲: ${MIN_HEMOGLOBIN_G_DL}–${MAX_HEMOGLOBIN_G_DL} g/dL · 1 g/dL = ${HEMOGLOBIN_G_L_PER_G_DL} g/L ≈ ${HEMOGLOBIN_MMOL_L_PER_G_DL} mmol/L`
            : unit === 'g_l'
              ? `有効範囲: ${MIN_HEMOGLOBIN_G_L}–${MAX_HEMOGLOBIN_G_L} g/L · 10 g/L = 1 g/dL ≈ ${HEMOGLOBIN_MMOL_L_PER_G_DL} mmol/L`
              : `有効範囲: ${MIN_HEMOGLOBIN_MMOL_L}–${MAX_HEMOGLOBIN_MMOL_L} mmol/L · 単量体（Fe換算）基準: 1 g/dL ≈ ${HEMOGLOBIN_MMOL_L_PER_G_DL} mmol/L`,
        resultsTitle: '換算結果と粗い貧血区分目安',
        roundedIntLabel: '整数丸め',
        factorLabels: {
          g_dl: 'g/L ÷ 10 · mmol/L ÷ 0.6206',
          g_l: `g/dL × ${HEMOGLOBIN_G_L_PER_G_DL}`,
          mmol_l: `g/dL × ${HEMOGLOBIN_MMOL_L_PER_G_DL}（単量体換算）`,
        },
        spectrumTitle: '参考スケール (g/L)',
        bands: {
          severe_anemia: '重度貧血の目安域',
          moderate_anemia: '中等度貧血の目安域',
          mild_anemia: '軽度貧血の目安域',
          normal: '一般的な参考範囲内',
          elevated: '一般的な参考上限超',
        } as Record<HemoglobinBand, string>,
        refSectionTitle: '成人 性別ごとの参考範囲・貧血重症度目安（平地・非妊娠）',
        refSectionSubtitle:
          '以下は WHO の平地・非妊娠成人における一般的な貧血分類の目安です（検査機関や国により男性 13.0–17.5 または 12.0–16.0 g/dL、女性 12.0–16.0 または 11.5–15.0 g/dL 等と幅があります）。必ず受診先の基準範囲をご確認ください。',
        tableTitles: {
          male: '成人男性 参考範囲',
          female: '成人女性（非妊娠）参考範囲',
        },
        colCategory: '区分',
        colGDl: 'g/dL',
        colGL: 'g/L',
        colMmolL: 'mmol/L',
        rowLabels: {
          male_severe: '重度貧血目安',
          male_moderate: '中等度貧血目安',
          male_mild: '軽度貧血目安',
          male_normal: '成人男性 一般参考範囲',
          male_elevated: '参考上限超',
          female_severe: '重度貧血目安',
          female_moderate: '中等度貧血目安',
          female_mild: '軽度貧血目安',
          female_normal: '成人女性 一般参考範囲',
          female_elevated: '参考上限超',
        } as Record<string, string>,
        formulaSectionTitle: '換算係数の根拠と臨床上の注意点',
        caveats: [
          {
            title: 'mmol/L 換算係数の定義（単量体／鉄当量基準）',
            desc: `SI 臨床検査の mmol/L はヘモグロビン単量体（四量体の 1/4、分子量約 16,114.5 g/mol、Fe 当量基準）を用いており、1 g/dL = 10 g/L ≈ ${HEMOGLOBIN_MMOL_L_PER_G_DL} mmol/L（1 mmol/L ≈ 1.6113 g/dL = 16.113 g/L）となります。四量体分子量（約 64,458 g/mol）基準とは 4 倍異なります。`,
          },
          {
            title: '標高・妊娠・年齢による変動',
            desc: '高地居住者では低酸素適応によりヘモグロビンが高くなるため、標高 1,000 m 以上では WHO 基準の上方補正が推奨されます。また妊娠中は血漿量増加により生理的に低値となり、小児・高齢者でも基準範囲が異なります。',
          },
          {
            title: '脱水・喫煙・その他検査項目との併用',
            desc: '脱水状態では濃縮により見かけ上高く、過剰輸液などでは低く出ることがあります。喫煙者では一酸化炭素ヘモグロビンの影響で高値傾向となります。評価には MCV・MCH・フェリチン・網状赤血球数などの併読が必要です。',
          },
          {
            title: '検査機関ごとの基準差',
            desc: '施設や国により基準範囲（男性 130–175 g/L / 120–160 g/L、女性 120–160 g/L / 115–150 g/L 等）は異なります。結果票の基準値と主治医の説明を優先してください。',
          },
        ],
        reportTitle: 'DevToolBox ヘモグロビン単位換算レポート',
        reportSexPrefix: '参考性別',
        reportBandPrefix: '参考区分',
        reportDisclaimer:
          '免責事項: 基準範囲・貧血区分は検査機関・標高・妊娠・個人差により異なります。mmol/L は単量体（Fe 当量、1 g/dL ≈ 0.6206 mmol/L）基準です。参考用であり医師の判断に代わるものではありません。',
        errors: {
          invalid_unit: '未対応の単位です。',
          invalid_sex: '未対応の性別区分です。',
          empty_value: 'ヘモグロビン値を入力してください。',
          invalid_value: '有効な数値を入力してください。',
          non_positive_value: '0 より大きい数値を入力してください。',
          value_out_of_range: `有効範囲は ${MIN_HEMOGLOBIN_G_DL}–${MAX_HEMOGLOBIN_G_DL} g/dL（${MIN_HEMOGLOBIN_G_L}–${MAX_HEMOGLOBIN_G_L} g/L、${MIN_HEMOGLOBIN_MMOL_L}–${MAX_HEMOGLOBIN_MMOL_L} mmol/L）です。`,
        } as Record<HemoglobinErrorCode, string>,
      }
    }

    return {
      disclaimerTitle:
        '仅供参考 · 不能替代医生判断 · 参考区间因实验室、海拔与个体而异',
      disclaimerBody:
        '血红蛋白（Hb）参考区间与贫血粗略分级（按世界卫生组织 WHO 海平面非孕成人标准列出）会受医院实验室试剂、居住地海拔、年龄、妊娠状态、水合状态及吸烟等因素影响而存在明显差异。本工具仅用于单位换算与科普参考，不能替代医生面诊与临床综合判断。',
      presetsLabel: '快捷预设',
      presetNames: {
        normal_male: '14.5 g/dL（成年男性常见）',
        normal_female: '130 g/L（成年女性常见）',
        mild_anemia: '11.4 g/dL（轻度偏低例）',
        moderate_anemia: '95 g/L（中度偏低例）',
        mmol_example: '9.0 mmol/L',
      } as Record<HemoglobinPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      converterTitle: '血红蛋白单位三向换算（g/dL ↔ g/L ↔ mmol/L）',
      sexLabel: '参考性别（非孕成人 · 海平面口径）',
      sexNames: {
        male: '成年男性',
        female: '成年女性',
      } as Record<HemoglobinSex, string>,
      unitLabel: '输入单位',
      inputLabel: '血红蛋白测定值（Hb / HGB）',
      inputHint:
        unit === 'g_dl'
          ? `有效范围：${MIN_HEMOGLOBIN_G_DL}–${MAX_HEMOGLOBIN_G_DL} g/dL · 1 g/dL = ${HEMOGLOBIN_G_L_PER_G_DL} g/L ≈ ${HEMOGLOBIN_MMOL_L_PER_G_DL} mmol/L`
          : unit === 'g_l'
            ? `有效范围：${MIN_HEMOGLOBIN_G_L}–${MAX_HEMOGLOBIN_G_L} g/L · 10 g/L = 1 g/dL ≈ ${HEMOGLOBIN_MMOL_L_PER_G_DL} mmol/L`
            : `有效范围：${MIN_HEMOGLOBIN_MMOL_L}–${MAX_HEMOGLOBIN_MMOL_L} mmol/L · 单体（Fe 当量）口径：1 g/dL ≈ ${HEMOGLOBIN_MMOL_L_PER_G_DL} mmol/L`,
      resultsTitle: '换算结果与参考分级',
      roundedIntLabel: '整数约值',
      factorLabels: {
        g_dl: 'g/L ÷ 10 · mmol/L ÷ 0.6206',
        g_l: `g/dL × ${HEMOGLOBIN_G_L_PER_G_DL}`,
        mmol_l: `g/dL × ${HEMOGLOBIN_MMOL_L_PER_G_DL}（单体口径）`,
      },
      spectrumTitle: '参考区间刻度 (g/L)',
      bands: {
        severe_anemia: '重度贫血参考区间',
        moderate_anemia: '中度贫血参考区间',
        mild_anemia: '轻度贫血参考区间',
        normal: '常见参考区间内',
        elevated: '高于常见参考上限',
      } as Record<HemoglobinBand, string>,
      refSectionTitle: '成人血红蛋白常见参考区间与贫血粗略分级对照表（按性别）',
      refSectionSubtitle:
        '下表采用 WHO 海平面非孕成人常见界值（部分国内教材与医院化验单亦标注男性 120–160 g/L、女性 115–150 g/L 或 110–150 g/L）。参考区间因实验室、海拔、年龄与个体而异，请以化验单参考范围与医生判断为准。',
      tableTitles: {
        male: '成年男性参考区间（海平面）',
        female: '成年女性参考区间（非孕期 · 海平面）',
      },
      colCategory: '分级',
      colGDl: 'g/dL',
      colGL: 'g/L',
      colMmolL: 'mmol/L',
      rowLabels: {
        male_severe: '重度贫血参考',
        male_moderate: '中度贫血参考',
        male_mild: '轻度贫血参考',
        male_normal: '男性常见参考区间',
        male_elevated: '高于常见上限',
        female_severe: '重度贫血参考',
        female_moderate: '中度贫血参考',
        female_mild: '轻度贫血参考',
        female_normal: '女性常见参考区间',
        female_elevated: '高于常见上限',
      } as Record<string, string>,
      formulaSectionTitle: '换算系数口径与临床注意事项',
      caveats: [
        {
          title: 'mmol/L 换算口径说明（单体 / Fe 当量）',
          desc: `临床血液学采用血红蛋白亚基单体（四聚体的 1/4，分子量约 16,114.5 g/mol，即铁当量口径）进行摩尔换算：1 g/dL = 10 g/L ≈ ${HEMOGLOBIN_MMOL_L_PER_G_DL} mmol/L（1 mmol/L ≈ 1.6113 g/dL = 16.113 g/L）。若按完整四聚体（~64,458 g/mol）计算数值仅为 1/4，并非临床检验单通用口径。`,
        },
        {
          title: '海拔高度、妊娠与年龄差异',
          desc: '长期居住在高原（通常海拔 ≥ 1,000 米）的人群因代偿性造血，血红蛋白参考阈值需相应上调；而孕期女性因血容量稀释，正常下限通常低于非孕成人；儿童与老年人的参考范围也有明显不同。',
        },
        {
          title: '脱水、吸烟与配套指标',
          desc: '严重脱水或血液浓缩会使测定值偏高，大量输液可能使数值偏低；长期吸烟者因碳氧血红蛋白增多，数值亦可偏高。评估贫血通常需结合红细胞压积（HCT）、MCV、MCH、铁蛋白与网织红细胞等指标。',
        },
        {
          title: '实验室与地区标准差异',
          desc: '不同医院仪器与地区指南略有差异（如部分机构采用男性 130–175 g/L 或 120–160 g/L，女性 120–160 g/L 或 115–150 g/L）。单次数值异常请勿自行补铁或服药，应及时复查并咨询医生。',
        },
      ],
      reportTitle: 'DevToolBox 血红蛋白单位换算报告',
      reportSexPrefix: '参考性别',
      reportBandPrefix: '粗略分级',
      reportDisclaimer:
        '免责声明：参考区间因实验室、海拔、妊娠状态与个体而异；mmol/L 按血红蛋白单体（Fe 当量，1 g/dL ≈ 0.6206 mmol/L）口径换算；结果仅供参考，不能替代医生判断。',
      errors: {
        invalid_unit: '不支持的血红蛋白单位。',
        invalid_sex: '不支持的性别选项。',
        empty_value: '请输入血红蛋白数值。',
        invalid_value: '请输入有效的数字格式。',
        non_positive_value: '输入数值必须大于 0。',
        value_out_of_range: `请输入有效范围：${MIN_HEMOGLOBIN_G_DL}–${MAX_HEMOGLOBIN_G_DL} g/dL（或 ${MIN_HEMOGLOBIN_G_L}–${MAX_HEMOGLOBIN_G_L} g/L、${MIN_HEMOGLOBIN_MMOL_L}–${MAX_HEMOGLOBIN_MMOL_L} mmol/L）。`,
      } as Record<HemoglobinErrorCode, string>,
    }
  }, [language, unit])

  const handleUnitSwitch = (nextUnit: HemoglobinUnit) => {
    if (nextUnit === unit) return
    const trimmed = value.trim()
    const parsed = Number(trimmed)
    if (trimmed && Number.isFinite(parsed) && parsed > 0) {
      const converted = convertHemoglobin(parsed, unit, nextUnit)
      if (nextUnit === 'g_l') {
        setValue(String(Math.round(converted * 10) / 10))
      } else {
        setValue(converted.toFixed(2))
      }
    }
    setUnit(nextUnit)
  }

  const applyPreset = (preset: HemoglobinPreset) => {
    setSex(preset.sex)
    setUnit(preset.unit)
    setValue(preset.value)
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
  }

  const spectrumSpec = SPECTRUM_SPECS[sex]
  const gaugePct = useMemo(() => {
    if (!data) return 0
    const span = spectrumSpec.maxGL - spectrumSpec.minGL
    return Math.max(
      1,
      Math.min(99, ((data.rawGL - spectrumSpec.minGL) / span) * 100)
    )
  }, [data, spectrumSpec.maxGL, spectrumSpec.minGL])

  const reportText = useMemo(() => {
    if (!data) return ''
    const lines = [
      ui.reportTitle,
      '------------------------------',
      `${ui.reportSexPrefix}: ${ui.sexNames[data.sex]}`,
      `g/dL:   ${data.gDl.toFixed(2)} g/dL`,
      `g/L:    ${data.gL.toFixed(1)} g/L (~${data.gLRoundedInt} g/L)`,
      `mmol/L: ${data.mmolL.toFixed(2)} mmol/L`,
      `${ui.reportBandPrefix}: ${ui.bands[data.band]}`,
      '------------------------------',
      ui.reportDisclaimer,
    ]
    return lines.join('\n')
  }, [data, ui])

  const renderRefTable = (
    title: string,
    rows: readonly HemoglobinReferenceRow[]
  ) => (
    <div className="rounded-lg border border-gray-200 dark:border-gray-800 p-4 space-y-3">
      <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
        {title}
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
              <th className="py-2 pr-3 font-medium">{ui.colCategory}</th>
              <th className="py-2 pr-3 font-medium">{ui.colGDl}</th>
              <th className="py-2 pr-3 font-medium">{ui.colGL}</th>
              <th className="py-2 font-medium">{ui.colMmolL}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
            {rows.map(row => (
              <tr key={row.id}>
                <td className="py-2 pr-3">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border whitespace-nowrap ${BAND_BADGE_COLORS[row.band]}`}
                  >
                    {ui.rowLabels[row.id]}
                  </span>
                </td>
                <td className="py-2 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                  {row.gDlRange}
                </td>
                <td className="py-2 pr-3 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                  {row.gLRange}
                </td>
                <td className="py-2 font-mono whitespace-nowrap text-gray-800 dark:text-gray-200">
                  {row.mmolLRange}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Disclaimer Banner */}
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

            {/* Sex Selector */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                {ui.sexLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['male', 'female'] as const).map(s => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSex(s)}
                    className={`px-3 py-2 rounded-lg text-sm font-medium border transition-colors ${
                      sex === s
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/40 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                  >
                    {ui.sexNames[s]}
                  </button>
                ))}
              </div>
            </div>

            {/* Unit Selector */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
                {ui.unitLabel}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {UNIT_OPTIONS.map(opt => (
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
                htmlFor="hemoglobin-value-input"
                className="block text-xs font-medium text-gray-600 dark:text-gray-400"
              >
                {ui.inputLabel}
              </label>
              <div className="relative">
                <input
                  id="hemoglobin-value-input"
                  type="number"
                  inputMode="decimal"
                  step={unit === 'g_l' ? '1' : '0.1'}
                  value={value}
                  onChange={e => setValue(e.target.value)}
                  className="input-field pr-20 font-mono text-lg"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono font-medium text-gray-400">
                  {UNIT_OPTIONS.find(u => u.id === unit)?.label}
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
                      unit === 'g_dl'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      g/dL
                    </div>
                    <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.gDl.toFixed(2)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.g_dl}
                    </div>
                  </div>

                  <div
                    className={`rounded-xl border p-3.5 ${
                      unit === 'g_l'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      g/L
                    </div>
                    <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.gL.toFixed(1)}
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400">
                      <span>
                        {ui.roundedIntLabel}:{' '}
                        <span className="font-mono font-semibold text-gray-700 dark:text-gray-200">
                          {data.gLRoundedInt}
                        </span>
                      </span>
                      <span className="font-mono">{ui.factorLabels.g_l}</span>
                    </div>
                  </div>

                  <div
                    className={`rounded-xl border p-3.5 ${
                      unit === 'mmol_l'
                        ? 'border-brand-300 dark:border-brand-700 bg-brand-50/70 dark:bg-brand-950/25'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40'
                    }`}
                  >
                    <div className="text-xs font-medium text-gray-600 dark:text-gray-400">
                      mmol/L
                    </div>
                    <div className="mt-1.5 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                      {data.mmolL.toFixed(2)}
                    </div>
                    <div className="mt-1 text-[11px] font-mono text-gray-500 dark:text-gray-400">
                      {ui.factorLabels.mmol_l}
                    </div>
                  </div>
                </div>

                {/* Spectrum Bar */}
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-1 text-xs text-gray-500 dark:text-gray-400">
                    <span>
                      {ui.sexNames[sex]} · {ui.spectrumTitle}
                    </span>
                    <span className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                      {data.gDl.toFixed(2)} g/dL · {data.gL.toFixed(1)} g/L ·{' '}
                      {data.mmolL.toFixed(2)} mmol/L
                    </span>
                  </div>
                  <div className="relative pt-2.5 pb-4">
                    <div className="h-3 w-full rounded-full overflow-hidden flex border border-gray-200 dark:border-gray-700">
                      {spectrumSpec.segments.map(seg => (
                        <div
                          key={seg.title}
                          style={{ width: `${seg.pct}%` }}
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
                    <div className="relative mt-1 text-[10px] sm:text-[11px] font-mono text-gray-500 dark:text-gray-400 h-4">
                      {spectrumSpec.ticks.map((tick, idx) => (
                        <span
                          key={tick.label}
                          style={
                            idx === 0
                              ? { left: '0%' }
                              : idx === spectrumSpec.ticks.length - 1
                                ? { right: '0%' }
                                : { left: `${tick.pct}%` }
                          }
                          className={`absolute ${
                            idx > 0 && idx < spectrumSpec.ticks.length - 1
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
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-gray-200 dark:border-gray-800 p-8 text-center text-sm text-gray-400">
                {error ? ui.errors[error] : '—'}
              </div>
            )}
          </section>
        </div>

        {/* Sex-based Reference Intervals */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-5">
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

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            {renderRefTable(ui.tableTitles.male, MALE_REFERENCE_RANGES)}
            {renderRefTable(ui.tableTitles.female, FEMALE_REFERENCE_RANGES)}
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
