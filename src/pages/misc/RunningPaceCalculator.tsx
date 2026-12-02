import { useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  calculateRunningPace,
  DISTANCE_PRESETS,
  formatDurationHMS,
  formatPaceMinSec,
  MAX_DISTANCE_KM,
  MAX_PACE_SECONDS,
  MAX_SPEED_KMH,
  MIN_DISTANCE_KM,
  MIN_PACE_SECONDS,
  MIN_SPEED_KMH,
  PACE_ZONES,
  QUICK_PACE_REFERENCE_SECONDS,
  type DistancePresetId,
  type PaceSpeedDirection,
  type PaceZoneId,
  type RunningPaceErrorCode,
  type RunningPaceMode,
} from '../../lib/runningPaceCalculator'
import {
  Activity,
  AlertCircle,
  ArrowLeftRight,
  Clock,
  Flag,
  Info,
  RotateCcw,
  Timer,
  TrendingUp,
} from 'lucide-react'

interface QuickPreset {
  id: 'tenk_500' | 'marathon_430' | 'half_target_145' | 'pace_to_speed_500'
  mode: RunningPaceMode
  paceMinutes: string
  paceSeconds: string
  distanceKm: string
  timeHours: string
  timeMinutes: string
  timeSeconds: string
  speedKmh: string
  paceSpeedDirection: PaceSpeedDirection
}

const QUICK_PRESETS: readonly QuickPreset[] = [
  {
    id: 'tenk_500',
    mode: 'pace_to_time',
    paceMinutes: '5',
    paceSeconds: '00',
    distanceKm: '10',
    timeHours: '0',
    timeMinutes: '50',
    timeSeconds: '00',
    speedKmh: '12',
    paceSpeedDirection: 'pace_to_speed',
  },
  {
    id: 'marathon_430',
    mode: 'pace_to_time',
    paceMinutes: '4',
    paceSeconds: '30',
    distanceKm: '42.195',
    timeHours: '3',
    timeMinutes: '09',
    timeSeconds: '53',
    speedKmh: '13.33',
    paceSpeedDirection: 'pace_to_speed',
  },
  {
    id: 'half_target_145',
    mode: 'time_to_pace',
    paceMinutes: '4',
    paceSeconds: '59',
    distanceKm: '21.0975',
    timeHours: '1',
    timeMinutes: '45',
    timeSeconds: '00',
    speedKmh: '12.06',
    paceSpeedDirection: 'pace_to_speed',
  },
  {
    id: 'pace_to_speed_500',
    mode: 'pace_speed',
    paceMinutes: '5',
    paceSeconds: '00',
    distanceKm: '10',
    timeHours: '0',
    timeMinutes: '50',
    timeSeconds: '00',
    speedKmh: '12',
    paceSpeedDirection: 'pace_to_speed',
  },
] as const

const ZONE_BADGE_COLORS: Record<
  PaceZoneId | 'extreme_fast' | 'extreme_slow',
  string
> = {
  easy: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
  aerobic:
    'bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800',
  race: 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800',
  interval:
    'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800',
  extreme_fast:
    'bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800',
  extreme_slow:
    'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700',
}

export default function RunningPaceCalculator() {
  const { language } = useI18n()

  const [mode, setMode] = useState<RunningPaceMode>('pace_to_time')
  const [paceMinutes, setPaceMinutes] = useState<string>('5')
  const [paceSeconds, setPaceSeconds] = useState<string>('00')
  const [distanceKm, setDistanceKm] = useState<string>('10')
  const [timeHours, setTimeHours] = useState<string>('1')
  const [timeMinutes, setTimeMinutes] = useState<string>('45')
  const [timeSeconds, setTimeSeconds] = useState<string>('00')
  const [speedKmh, setSpeedKmh] = useState<string>('12')
  const [paceSpeedDirection, setPaceSpeedDirection] =
    useState<PaceSpeedDirection>('pace_to_speed')

  const result = useMemo(
    () =>
      calculateRunningPace({
        mode,
        paceMinutes,
        paceSeconds,
        distanceKm,
        timeHours,
        timeMinutes,
        timeSeconds,
        speedKmh,
        paceSpeedDirection,
      }),
    [
      mode,
      paceMinutes,
      paceSeconds,
      distanceKm,
      timeHours,
      timeMinutes,
      timeSeconds,
      speedKmh,
      paceSpeedDirection,
    ]
  )

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        inputTitle: 'Running Pace & Speed Parameters',
        presetsLabel: 'Quick Scenarios',
        presetNames: {
          tenk_500: '10K @ 5:00/km',
          marathon_430: 'Full Marathon @ 4:30/km',
          half_target_145: 'Half Marathon in 1:45:00',
          pace_to_speed_500: 'Pace 5:00/km → Speed',
        } as Record<QuickPreset['id'], string>,
        resetBtn: 'Reset',
        copySummary: 'Copy Report',
        modeLabel: 'Conversion Mode',
        modes: {
          pace_to_time: 'Pace + Distance → Finish Time',
          time_to_pace: 'Distance + Target Time → Pace & Speed',
          pace_speed: 'Pace ↔ Speed Converter',
        } as Record<RunningPaceMode, string>,
        paceLabel: 'Pace (min / km)',
        paceMinUnit: 'min',
        paceSecUnit: 'sec',
        paceHint: "1'00\" – 30'00\"/km",
        distanceLabel: 'Distance (km)',
        distanceHint: `${MIN_DISTANCE_KM}–${MAX_DISTANCE_KM} km`,
        distancePresetsLabel: 'Race Distances',
        distancePresetNames: {
          '5k': '5K (5 km)',
          '10k': '10K (10 km)',
          half_marathon: 'Half Marathon (21.0975 km)',
          marathon: 'Full Marathon (42.195 km)',
        } as Record<DistancePresetId, string>,
        distanceShortNames: {
          '5k': '5K',
          '10k': '10K',
          half_marathon: 'Half Marathon',
          marathon: 'Full Marathon',
        } as Record<DistancePresetId, string>,
        targetTimeLabel: 'Target Finish Time (H : M : S)',
        hourUnit: 'h',
        minUnit: 'm',
        secUnit: 's',
        directionLabel: 'Direction',
        dirPaceToSpeed: 'Pace → Speed (km/h)',
        dirSpeedToPace: 'Speed (km/h) → Pace',
        swapDirection: 'Swap',
        speedLabel: 'Running Speed (km/h)',
        speedHint: `${MIN_SPEED_KMH}–${MAX_SPEED_KMH} km/h`,
        cardTimeTitle: 'Finish Time',
        cardTimeSub: (dist: number) => `For ${dist} km`,
        cardTimeSubDefault: 'Estimated for 10 km reference',
        cardPaceTitle: 'Pace',
        cardSpeedTitle: 'Speed',
        cardSpeedSub: (ms: number) => `${ms} m/s · 60 ÷ pace`,
        zoneNames: {
          easy: 'Easy / Jogging',
          aerobic: 'Aerobic / Base',
          race: 'Marathon / Threshold',
          interval: 'Interval / Speed',
          extreme_fast: 'Sprint / Elite',
          extreme_slow: 'Walking / Recovery',
        } as Record<PaceZoneId | 'extreme_fast' | 'extreme_slow', string>,
        projectionsTitle: 'Standard Distance Projections',
        projectionsSubtitle:
          'Estimated finish times at the current pace (click to switch distance)',
        splitsTitle: 'Per-Kilometer Split Table (First 10 km)',
        splitsSubtitle:
          'Cumulative elapsed time at each kilometer checkpoint',
        colKm: 'Split',
        colCumulative: 'Cumulative Time',
        colDelta: 'Per-km Pace',
        kmSuffix: 'km',
        zonesTitle: 'Pace-Speed Zones & Reference Table',
        zonesSubtitle:
          'Typical training pace ranges and quick pace ↔ speed conversion (click any row to apply pace)',
        zoneDescriptions: {
          easy: 'Conversational recovery runs & aerobic foundation',
          aerobic: 'Steady endurance & fat-metabolism building',
          race: 'Lactate threshold, tempo & marathon race effort',
          interval: 'High-intensity 400m–1000m intervals & VO2max work',
        } as Record<PaceZoneId, string>,
        colPace: 'Pace (/km)',
        colSpeed: 'Speed (km/h)',
        colApply: 'Apply',
        applyBtn: 'Use',
        disclaimerTitle: 'Mathematical Conversion Notice',
        disclaimerText:
          'All finish times, paces, speeds, and splits are pure mathematical conversions assuming uniform pacing. Actual race results are significantly affected by fitness, elevation, terrain, weather, hydration, and pacing strategy.',
        errors: {
          invalid_pace: `Please enter a valid pace (minutes ≥ 0, seconds 0–59, total pace between ${Math.floor(MIN_PACE_SECONDS / 60)}'00" and ${Math.floor(MAX_PACE_SECONDS / 60)}'00"/km).`,
          invalid_distance: `Please enter a valid distance between ${MIN_DISTANCE_KM} and ${MAX_DISTANCE_KM} km (0 or negative values are not allowed).`,
          invalid_time:
            'Please enter a valid finish time (hours ≥ 0, minutes/seconds 0–59, total time > 0).',
          invalid_speed: `Please enter a valid speed between ${MIN_SPEED_KMH} and ${MAX_SPEED_KMH} km/h (0 or negative values are not allowed).`,
        } as Record<RunningPaceErrorCode, string>,
        reportTitle: 'Running Pace Calculation Report',
        reportDistance: 'Distance',
        reportPace: 'Pace',
        reportSpeed: 'Speed',
        reportTime: 'Finish Time',
      }
    }

    if (language === 'ja-JP') {
      return {
        inputTitle: 'ランニングペース・速度設定',
        presetsLabel: 'クイック例',
        presetNames: {
          tenk_500: '10km · ペース 5:00/km',
          marathon_430: 'フルマラソン · ペース 4:30/km',
          half_target_145: 'ハーフ目標 1:45:00 逆算',
          pace_to_speed_500: 'ペース 5:00/km → 時速',
        } as Record<QuickPreset['id'], string>,
        resetBtn: 'リセット',
        copySummary: '結果をコピー',
        modeLabel: '換算モード',
        modes: {
          pace_to_time: 'ペース + 距離 → 完走タイム',
          time_to_pace: '距離 + 目標タイム → 必要ペース・時速',
          pace_speed: 'ペース ↔ 時速 相互換算',
        } as Record<RunningPaceMode, string>,
        paceLabel: 'ペース（分 / km）',
        paceMinUnit: '分',
        paceSecUnit: '秒',
        paceHint: "1'00\" – 30'00\"/km",
        distanceLabel: '距離（km）',
        distanceHint: `${MIN_DISTANCE_KM}–${MAX_DISTANCE_KM} km`,
        distancePresetsLabel: '定番距離',
        distancePresetNames: {
          '5k': '5km',
          '10k': '10km',
          half_marathon: 'ハーフ (21.0975 km)',
          marathon: 'フル (42.195 km)',
        } as Record<DistancePresetId, string>,
        distanceShortNames: {
          '5k': '5km',
          '10k': '10km',
          half_marathon: 'ハーフマラソン',
          marathon: 'フルマラソン',
        } as Record<DistancePresetId, string>,
        targetTimeLabel: '目標完走タイム（時 : 分 : 秒）',
        hourUnit: '時間',
        minUnit: '分',
        secUnit: '秒',
        directionLabel: '換算方向',
        dirPaceToSpeed: 'ペース → 時速 (km/h)',
        dirSpeedToPace: '時速 (km/h) → ペース',
        swapDirection: '切替',
        speedLabel: '時速（km/h）',
        speedHint: `${MIN_SPEED_KMH}–${MAX_SPEED_KMH} km/h`,
        cardTimeTitle: '完走タイム',
        cardTimeSub: (dist: number) => `距離 ${dist} km の場合`,
        cardTimeSubDefault: '10 km 走行時の目安タイム',
        cardPaceTitle: 'ペース',
        cardSpeedTitle: '時速',
        cardSpeedSub: (ms: number) => `${ms} m/秒 · 60 ÷ ペース`,
        zoneNames: {
          easy: 'ジョグ・リカバリー',
          aerobic: '有酸素・ベース走',
          race: 'マラソン・ペース走',
          interval: 'インターバル・スピード',
          extreme_fast: 'スプリント・エリート',
          extreme_slow: 'ウォーキング・回復',
        } as Record<PaceZoneId | 'extreme_fast' | 'extreme_slow', string>,
        projectionsTitle: '主要距離の完走予想タイム',
        projectionsSubtitle:
          '現在のペースで走った場合の参考タイム（クリックで距離を選択）',
        splitsTitle: '1km ごとのラップタイム表（最初の 10 km）',
        splitsSubtitle: '各地点までの累計通過タイム',
        colKm: '距離地点',
        colCumulative: '累計タイム',
        colDelta: '区間ペース',
        kmSuffix: 'km',
        zonesTitle: 'ペース・時速ゾーン目安＆早見表',
        zonesSubtitle:
          '代表的なトレーニング強度区分とペース↔時速対照表（行をクリックで適用）',
        zoneDescriptions: {
          easy: '会話できる余裕のあるジョギング・基礎持久力づくり',
          aerobic: '心肺機能と持久力を高める安定した有酸素ランニング',
          race: '乳酸閾値・ハーフやフルの目標レースペース帯',
          interval: '400m〜1000m の高強度インターバルやスピード練習',
        } as Record<PaceZoneId, string>,
        colPace: 'ペース (/km)',
        colSpeed: '時速 (km/h)',
        colApply: '操作',
        applyBtn: '適用',
        disclaimerTitle: '純粋な数学的換算に関する注意',
        disclaimerText:
          '表示される完走タイム・ペース・時速・ラップは一定速度を仮定した純粋な数学的換算値です。実際の記録は体調、勾配、路面状況、気温や天候によって大きく変動します。',
        errors: {
          invalid_pace: `有効なペースを入力してください（分 ≥ 0、秒 0–59、合計 ${Math.floor(MIN_PACE_SECONDS / 60)}'00"〜${Math.floor(MAX_PACE_SECONDS / 60)}'00"/km）。`,
          invalid_distance: `有効な距離（${MIN_DISTANCE_KM}〜${MAX_DISTANCE_KM} km、0以下不可）を入力してください。`,
          invalid_time:
            '有効な完走タイムを入力してください（時 ≥ 0、分・秒 0–59、合計時間 > 0）。',
          invalid_speed: `有効な時速（${MIN_SPEED_KMH}〜${MAX_SPEED_KMH} km/h、0以下不可）を入力してください。`,
        } as Record<RunningPaceErrorCode, string>,
        reportTitle: 'ランニングペース計算レポート',
        reportDistance: '距離',
        reportPace: 'ペース',
        reportSpeed: '時速',
        reportTime: '完走タイム',
      }
    }

    return {
      inputTitle: '配速、距离与时间设置',
      presetsLabel: '常用场景预设',
      presetNames: {
        tenk_500: "10K · 5'00\"/km",
        marathon_430: "全马 · 4'30\"/km",
        half_target_145: '半马反推 · 1:45:00',
        pace_to_speed_500: "配速 5'00\"/km → 时速",
      } as Record<QuickPreset['id'], string>,
      resetBtn: '重置',
      copySummary: '复制报告',
      modeLabel: '换算模式',
      modes: {
        pace_to_time: '已知配速 + 距离 → 完赛时间',
        time_to_pace: '已知距离 + 目标完赛时间 → 反推配速与时速',
        pace_speed: '配速 ↔ 时速换算',
      } as Record<RunningPaceMode, string>,
      paceLabel: '配速（分 / 公里）',
      paceMinUnit: '分',
      paceSecUnit: '秒',
      paceHint: "1'00\" – 30'00\"/km",
      distanceLabel: '跑步距离（公里）',
      distanceHint: `${MIN_DISTANCE_KM}–${MAX_DISTANCE_KM} km`,
      distancePresetsLabel: '快捷距离',
      distancePresetNames: {
        '5k': '5K (5 km)',
        '10k': '10K (10 km)',
        half_marathon: '半马 (21.0975K)',
        marathon: '全马 (42.195K)',
      } as Record<DistancePresetId, string>,
      distanceShortNames: {
        '5k': '5K',
        '10k': '10K',
        half_marathon: '半程马拉松',
        marathon: '全程马拉松',
      } as Record<DistancePresetId, string>,
      targetTimeLabel: '目标完赛时间（时 : 分 : 秒）',
      hourUnit: '时',
      minUnit: '分',
      secUnit: '秒',
      directionLabel: '换算方向',
      dirPaceToSpeed: '已知配速 → 时速 (km/h)',
      dirSpeedToPace: '已知时速 (km/h) → 配速',
      swapDirection: '切换方向',
      speedLabel: '跑步时速（km/h）',
      speedHint: `${MIN_SPEED_KMH}–${MAX_SPEED_KMH} km/h`,
      cardTimeTitle: '完赛时间',
      cardTimeSub: (dist: number) => `按 ${dist} km 全程匀速估算`,
      cardTimeSubDefault: '按 10 km 参考距离估算',
      cardPaceTitle: '跑步配速',
      cardSpeedTitle: '跑步时速',
      cardSpeedSub: (ms: number) => `折合 ${ms} m/s · 60 ÷ 配速(分)`,
      zoneNames: {
        easy: '慢跑 / 轻松跑区间',
        aerobic: '有氧耐力跑区间',
        race: '节奏 / 比赛配速区间',
        interval: '间歇 / 冲刺配速区间',
        extreme_fast: '冲刺 / 极限配速',
        extreme_slow: '快走 / 恢复配速',
      } as Record<PaceZoneId | 'extreme_fast' | 'extreme_slow', string>,
      projectionsTitle: '常见距离完赛时间预测',
      projectionsSubtitle:
        '按当前配速推算 5K / 10K / 半马 / 全马完赛用时（点击可切换该距离）',
      splitsTitle: '每公里分段用时表（前 10 公里）',
      splitsSubtitle: '按匀速配速逐公里累计用时（时:分:秒）',
      colKm: '公里数',
      colCumulative: '累计用时',
      colDelta: '单公里配速',
      kmSuffix: 'km',
      zonesTitle: '配速-速度对照与训练区间参考',
      zonesSubtitle:
        '常见慢跑 / 有氧 / 比赛 / 间歇区间说明与常用配速速查（点击任意行一键套用）',
      zoneDescriptions: {
        easy: '日常恢复跑、有氧打底，保持可轻松完整说话的节奏',
        aerobic: '稳态有氧耐力训练，提升心肺效率与长距离续航',
        race: '乳酸阈值节奏跑与半马/全马目标比赛配速参考区间',
        interval: '高强度 400m–1000m 间歇冲刺，重点刺激最大摄氧量',
      } as Record<PaceZoneId, string>,
      colPace: '配速 (/km)',
      colSpeed: '时速 (km/h)',
      colApply: '操作',
      applyBtn: '套用',
      disclaimerTitle: '纯数学换算提示',
      disclaimerText:
        '本工具的所有完赛时间、配速、时速与分段用时均基于匀速假设的纯数学换算，实际跑步与比赛成绩会受到个人体能状态、坡度起伏、路面路况、气温湿度及配速分配策略的影响，仅供参考。',
      errors: {
        invalid_pace: `请输入有效配速（分钟 ≥ 0，秒数为 0–59 整数，且配速需在 ${Math.floor(MIN_PACE_SECONDS / 60)}'00"–${Math.floor(MAX_PACE_SECONDS / 60)}'00"/km 范围内）。`,
        invalid_distance: `请输入 ${MIN_DISTANCE_KM}–${MAX_DISTANCE_KM} km 之间的有效距离（不允许 0 或负数）。`,
        invalid_time:
          '请输入有效的完赛时间（小时 ≥ 0，分与秒为 0–59 整数，总时长需大于 0）。',
        invalid_speed: `请输入 ${MIN_SPEED_KMH}–${MAX_SPEED_KMH} km/h 之间的有效时速（不允许 0 或负数）。`,
      } as Record<RunningPaceErrorCode, string>,
      reportTitle: '跑步配速换算报告',
      reportDistance: '距离',
      reportPace: '配速',
      reportSpeed: '时速',
      reportTime: '完赛时间',
    }
  }, [language])

  const calcData = 'data' in result ? result.data : null
  const calcError = 'error' in result ? result.error : null

  const applyQuickPreset = (preset: QuickPreset) => {
    setMode(preset.mode)
    setPaceMinutes(preset.paceMinutes)
    setPaceSeconds(preset.paceSeconds)
    setDistanceKm(preset.distanceKm)
    setTimeHours(preset.timeHours)
    setTimeMinutes(preset.timeMinutes)
    setTimeSeconds(preset.timeSeconds)
    setSpeedKmh(preset.speedKmh)
    setPaceSpeedDirection(preset.paceSpeedDirection)
  }

  const handleReset = () => {
    applyQuickPreset(QUICK_PRESETS[0])
  }

  const applyReferencePace = (totalPaceSeconds: number) => {
    const fmt = formatPaceMinSec(totalPaceSeconds)
    setPaceMinutes(String(fmt.minutes))
    setPaceSeconds(String(fmt.seconds).padStart(2, '0'))
    setSpeedKmh(String(Number((3600 / totalPaceSeconds).toFixed(2))))
    if (mode === 'time_to_pace') {
      setMode('pace_to_time')
    } else if (mode === 'pace_speed') {
      setPaceSpeedDirection('pace_to_speed')
    }
  }

  const handleSelectDistancePreset = (km: number) => {
    setDistanceKm(String(km))
    if (mode === 'pace_speed') {
      setMode('pace_to_time')
    }
  }

  const summaryText = useMemo(() => {
    if (!calcData) return ''
    const lines = [
      ui.reportTitle,
      `${ui.reportDistance}: ${calcData.distanceKm} km`,
      `${ui.reportPace}: ${calcData.formattedPace}`,
      `${ui.reportSpeed}: ${calcData.speedKmh.toFixed(2)} km/h`,
      `${ui.reportTime}: ${calcData.formattedTotalTime}`,
    ]
    return lines.join('\n')
  }, [calcData, ui])

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Input Card */}
        <div className="card p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Timer className="w-5 h-5 text-brand-500" />
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {ui.inputTitle}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {calcData && <CopyButton text={summaryText} label={ui.copySummary} />}
              <button
                type="button"
                onClick={handleReset}
                className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{ui.resetBtn}</span>
              </button>
            </div>
          </div>

          {/* Quick Scenario Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {ui.presetsLabel}:
            </span>
            {QUICK_PRESETS.map(preset => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyQuickPreset(preset)}
                className="text-xs px-2.5 py-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 text-gray-700 dark:text-gray-300 hover:border-brand-400 dark:hover:border-brand-500 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
              >
                {ui.presetNames[preset.id]}
              </button>
            ))}
          </div>

          {/* Mode Tabs */}
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {ui.modeLabel}
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(
                ['pace_to_time', 'time_to_pace', 'pace_speed'] as RunningPaceMode[]
              ).map(m => {
                const active = mode === m
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    className={`px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium border text-left transition-colors ${
                      active
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/40 text-gray-600 dark:text-gray-300 hover:border-gray-300 dark:hover:border-gray-700'
                    }`}
                  >
                    {ui.modes[m]}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Mode-Specific Inputs */}
          <div className="pt-2 border-t border-gray-100 dark:border-gray-800 space-y-4">
            {/* Pace Input (shown in pace_to_time OR pace_speed with pace_to_speed) */}
            {(mode === 'pace_to_time' ||
              (mode === 'pace_speed' && paceSpeedDirection === 'pace_to_speed')) && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="label text-xs mb-0 flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-brand-500" />
                    <span>{ui.paceLabel}</span>
                  </label>
                  <span className="text-[11px] text-gray-400 dark:text-gray-500 font-mono">
                    {ui.paceHint}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:max-w-sm gap-3">
                  <div className="relative">
                    <input
                      aria-label={`${ui.paceLabel} ${ui.paceMinUnit}`}
                      type="number"
                      min={1}
                      max={30}
                      step={1}
                      value={paceMinutes}
                      onChange={e => setPaceMinutes(e.target.value)}
                      className={`input-field font-mono pr-10 ${
                        calcError === 'invalid_pace'
                          ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                          : ''
                      }`}
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                      {ui.paceMinUnit}
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      aria-label={`${ui.paceLabel} ${ui.paceSecUnit}`}
                      type="number"
                      min={0}
                      max={59}
                      step={1}
                      value={paceSeconds}
                      onChange={e => setPaceSeconds(e.target.value)}
                      className={`input-field font-mono pr-10 ${
                        calcError === 'invalid_pace'
                          ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                          : ''
                      }`}
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                      {ui.paceSecUnit}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Distance Input (shown in pace_to_time and time_to_pace) */}
            {(mode === 'pace_to_time' || mode === 'time_to_pace') && (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                <div className="md:col-span-5">
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor="rpc-distance"
                      className="label text-xs mb-0 flex items-center gap-1.5"
                    >
                      <Flag className="w-3.5 h-3.5 text-emerald-500" />
                      <span>{ui.distanceLabel}</span>
                    </label>
                    <span className="text-[11px] text-gray-400 dark:text-gray-500 font-mono">
                      {ui.distanceHint}
                    </span>
                  </div>
                  <input
                    id="rpc-distance"
                    type="number"
                    min={MIN_DISTANCE_KM}
                    max={MAX_DISTANCE_KM}
                    step="any"
                    value={distanceKm}
                    onChange={e => setDistanceKm(e.target.value)}
                    className={`input-field font-mono ${
                      calcError === 'invalid_distance'
                        ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                        : ''
                    }`}
                  />
                </div>

                <div className="md:col-span-7 flex flex-wrap items-center gap-2">
                  <span className="text-xs text-gray-400 dark:text-gray-500 mr-1">
                    {ui.distancePresetsLabel}:
                  </span>
                  {DISTANCE_PRESETS.map(preset => {
                    const isSelected =
                      Number(distanceKm.trim()) === preset.distanceKm
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setDistanceKm(String(preset.distanceKm))}
                        className={`px-3 py-2 rounded-lg text-xs font-mono font-medium border transition-colors ${
                          isSelected
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300'
                            : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 text-gray-600 dark:text-gray-300 hover:border-gray-300 dark:hover:border-gray-600'
                        }`}
                      >
                        {ui.distancePresetNames[preset.id]}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Target Finish Time Input (shown in time_to_pace) */}
            {mode === 'time_to_pace' && (
              <div className="space-y-1.5">
                <label className="label text-xs mb-0 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-500" />
                  <span>{ui.targetTimeLabel}</span>
                </label>
                <div className="grid grid-cols-3 sm:max-w-md gap-3">
                  <div className="relative">
                    <input
                      aria-label={`${ui.targetTimeLabel} ${ui.hourUnit}`}
                      type="number"
                      min={0}
                      max={99}
                      step={1}
                      value={timeHours}
                      onChange={e => setTimeHours(e.target.value)}
                      className={`input-field font-mono pr-10 ${
                        calcError === 'invalid_time'
                          ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                          : ''
                      }`}
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                      {ui.hourUnit}
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      aria-label={`${ui.targetTimeLabel} ${ui.minUnit}`}
                      type="number"
                      min={0}
                      max={59}
                      step={1}
                      value={timeMinutes}
                      onChange={e => setTimeMinutes(e.target.value)}
                      className={`input-field font-mono pr-10 ${
                        calcError === 'invalid_time'
                          ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                          : ''
                      }`}
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                      {ui.minUnit}
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      aria-label={`${ui.targetTimeLabel} ${ui.secUnit}`}
                      type="number"
                      min={0}
                      max={59}
                      step={1}
                      value={timeSeconds}
                      onChange={e => setTimeSeconds(e.target.value)}
                      className={`input-field font-mono pr-10 ${
                        calcError === 'invalid_time'
                          ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                          : ''
                      }`}
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                      {ui.secUnit}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Pace <-> Speed Direction & Speed Input */}
            {mode === 'pace_speed' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                    {ui.directionLabel}:
                  </span>
                  <button
                    type="button"
                    onClick={() => setPaceSpeedDirection('pace_to_speed')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      paceSpeedDirection === 'pace_to_speed'
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300'
                    }`}
                  >
                    {ui.dirPaceToSpeed}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaceSpeedDirection('speed_to_pace')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      paceSpeedDirection === 'speed_to_pace'
                        ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/30 text-brand-700 dark:text-brand-300'
                        : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300'
                    }`}
                  >
                    {ui.dirSpeedToPace}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPaceSpeedDirection(prev =>
                        prev === 'pace_to_speed'
                          ? 'speed_to_pace'
                          : 'pace_to_speed'
                      )
                    }
                    className="btn-secondary text-xs py-1.5 px-2.5 flex items-center gap-1"
                  >
                    <ArrowLeftRight className="w-3.5 h-3.5" />
                    <span>{ui.swapDirection}</span>
                  </button>
                </div>

                {paceSpeedDirection === 'speed_to_pace' && (
                  <div className="sm:max-w-xs space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="rpc-speed"
                        className="label text-xs mb-0 flex items-center gap-1.5"
                      >
                        <TrendingUp className="w-3.5 h-3.5 text-brand-500" />
                        <span>{ui.speedLabel}</span>
                      </label>
                      <span className="text-[11px] text-gray-400 dark:text-gray-500 font-mono">
                        {ui.speedHint}
                      </span>
                    </div>
                    <input
                      id="rpc-speed"
                      type="number"
                      min={MIN_SPEED_KMH}
                      max={MAX_SPEED_KMH}
                      step="0.1"
                      value={speedKmh}
                      onChange={e => setSpeedKmh(e.target.value)}
                      className={`input-field font-mono ${
                        calcError === 'invalid_speed'
                          ? 'border-red-500 focus:ring-red-500/30 focus:border-red-500'
                          : ''
                      }`}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Validation Error Alert */}
        {calcError ? (
          <div
            role="alert"
            className="card p-4 border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 flex items-center gap-3 text-red-700 dark:text-red-300"
          >
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <span className="text-sm font-medium">{ui.errors[calcError]}</span>
          </div>
        ) : calcData ? (
          <>
            {/* Top 3 Result Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="card p-5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                    {ui.cardTimeTitle}
                  </span>
                  <Clock className="w-4 h-4 text-brand-500" />
                </div>
                <div className="text-3xl font-extrabold font-mono text-brand-600 dark:text-brand-400">
                  {calcData.formattedTotalTime}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {calcData.mode === 'pace_speed'
                    ? ui.cardTimeSubDefault
                    : ui.cardTimeSub(calcData.distanceKm)}
                </p>
              </div>

              <div className="card p-5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                    {ui.cardPaceTitle}
                  </span>
                  <Activity className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="text-3xl font-extrabold font-mono text-emerald-600 dark:text-emerald-400">
                  {calcData.formattedPace}
                </div>
                <div>
                  <span
                    className={`inline-block text-[11px] px-2 py-0.5 rounded-full border font-medium ${ZONE_BADGE_COLORS[calcData.zoneId]}`}
                  >
                    {ui.zoneNames[calcData.zoneId]}
                  </span>
                </div>
              </div>

              <div className="card p-5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                    {ui.cardSpeedTitle}
                  </span>
                  <TrendingUp className="w-4 h-4 text-orange-500" />
                </div>
                <div className="text-3xl font-extrabold font-mono text-orange-600 dark:text-orange-400">
                  {calcData.speedKmh.toFixed(2)}{' '}
                  <span className="text-sm font-normal text-gray-500 dark:text-gray-400">
                    km/h
                  </span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 font-mono">
                  {ui.cardSpeedSub(Number((calcData.speedKmh / 3.6).toFixed(2)))}
                </p>
              </div>
            </div>

            {/* Standard Distance Projections */}
            <div className="card p-5 sm:p-6 space-y-4">
              <div>
                <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  {ui.projectionsTitle}
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.projectionsSubtitle}
                </p>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {calcData.raceProjections.map(proj => {
                  const isCurrent =
                    calcData.mode !== 'pace_speed' &&
                    Math.abs(calcData.distanceKm - proj.distanceKm) < 1e-4
                  return (
                    <button
                      key={proj.id}
                      type="button"
                      onClick={() => handleSelectDistancePreset(proj.distanceKm)}
                      className={`p-3.5 rounded-xl border text-left transition-colors ${
                        isCurrent
                          ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/30'
                          : 'border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40 hover:border-brand-400 dark:hover:border-brand-500'
                      }`}
                    >
                      <div className="text-xs font-medium text-gray-500 dark:text-gray-400">
                        {ui.distanceShortNames[proj.id]} · {proj.distanceKm}{' '}
                        {ui.kmSuffix}
                      </div>
                      <div className="mt-1 text-lg font-bold font-mono text-gray-900 dark:text-gray-100">
                        {proj.formattedTime}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Per-Kilometer Split Table (First 10 km) */}
            <div className="card p-5 sm:p-6 space-y-4">
              <div>
                <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  {ui.splitsTitle}
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  {ui.splitsSubtitle}
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                      <th className="py-2 pr-3 font-medium">{ui.colKm}</th>
                      <th className="py-2 pr-3 font-medium text-right">
                        {ui.colCumulative}
                      </th>
                      <th className="py-2 font-medium text-right">
                        {ui.colDelta}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                    {calcData.splits.map(split => (
                      <tr key={split.kmLabel}>
                        <td className="py-2 pr-3 font-mono font-medium text-gray-800 dark:text-gray-200">
                          {split.kmLabel} {ui.kmSuffix}
                        </td>
                        <td className="py-2 pr-3 font-mono text-right font-semibold text-brand-600 dark:text-brand-400">
                          {split.formattedTime}
                        </td>
                        <td className="py-2 font-mono text-right text-gray-500 dark:text-gray-400">
                          {calcData.formattedPace}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : null}

        {/* Pace-Speed Reference Zones & Cheat Sheet */}
        <div className="card p-5 sm:p-6 space-y-5">
          <div>
            <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">
              {ui.zonesTitle}
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              {ui.zonesSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {PACE_ZONES.map(zone => {
              const isCurrent = calcData?.zoneId === zone.id
              const minFmt = formatPaceMinSec(zone.minPaceSeconds).formatted
              const maxFmt = formatPaceMinSec(zone.maxPaceSeconds).formatted
              return (
                <div
                  key={zone.id}
                  className={`p-3.5 rounded-xl border space-y-1.5 ${
                    isCurrent
                      ? 'border-brand-500 bg-brand-50/40 dark:bg-brand-950/20'
                      : 'border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full border font-medium ${ZONE_BADGE_COLORS[zone.id]}`}
                    >
                      {ui.zoneNames[zone.id]}
                    </span>
                  </div>
                  <div className="text-sm font-mono font-semibold text-gray-900 dark:text-gray-100">
                    {minFmt.replace('/km', '')} – {maxFmt}
                  </div>
                  <div className="text-xs font-mono text-gray-500 dark:text-gray-400">
                    {zone.minSpeedKmh} – {zone.maxSpeedKmh} km/h
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
                    {ui.zoneDescriptions[zone.id]}
                  </p>
                </div>
              )
            })}
          </div>

          {/* Quick Reference Table */}
          <div className="overflow-x-auto pt-2">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-800 text-xs text-gray-500 dark:text-gray-400">
                  <th className="py-2 pr-3 font-medium">{ui.colPace}</th>
                  <th className="py-2 pr-3 font-medium text-right">
                    {ui.colSpeed}
                  </th>
                  <th className="py-2 pr-3 font-medium text-right">5K</th>
                  <th className="py-2 pr-3 font-medium text-right">10K</th>
                  <th className="py-2 pr-3 font-medium text-right">
                    {ui.distanceShortNames.half_marathon}
                  </th>
                  <th className="py-2 pr-3 font-medium text-right">
                    {ui.distanceShortNames.marathon}
                  </th>
                  <th className="py-2 font-medium text-right">{ui.colApply}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800/80">
                {QUICK_PACE_REFERENCE_SECONDS.map(paceSec => {
                  const fmt = formatPaceMinSec(paceSec)
                  const speed = (3600 / paceSec).toFixed(2)
                  return (
                    <tr
                      key={paceSec}
                      className="hover:bg-gray-50 dark:hover:bg-gray-900/50 transition-colors"
                    >
                      <td className="py-2 pr-3 font-mono font-semibold text-gray-800 dark:text-gray-200">
                        {fmt.formatted}
                      </td>
                      <td className="py-2 pr-3 font-mono text-right text-gray-600 dark:text-gray-300">
                        {speed} km/h
                      </td>
                      <td className="py-2 pr-3 font-mono text-right text-gray-600 dark:text-gray-300">
                        {formatDurationHMS(paceSec * 5)}
                      </td>
                      <td className="py-2 pr-3 font-mono text-right text-gray-600 dark:text-gray-300">
                        {formatDurationHMS(paceSec * 10)}
                      </td>
                      <td className="py-2 pr-3 font-mono text-right text-gray-600 dark:text-gray-300">
                        {formatDurationHMS(paceSec * 21.0975)}
                      </td>
                      <td className="py-2 pr-3 font-mono text-right text-gray-600 dark:text-gray-300">
                        {formatDurationHMS(paceSec * 42.195)}
                      </td>
                      <td className="py-2 text-right">
                        <button
                          type="button"
                          onClick={() => applyReferencePace(paceSec)}
                          className="text-xs font-medium text-brand-600 dark:text-brand-400 hover:underline"
                        >
                          {ui.applyBtn}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="card p-4 bg-gray-50/70 dark:bg-gray-900/60 flex items-start gap-3">
          <Info className="w-4 h-4 text-gray-500 dark:text-gray-400 mt-0.5 flex-shrink-0" />
          <div className="space-y-0.5">
            <div className="text-xs font-semibold text-gray-700 dark:text-gray-300">
              {ui.disclaimerTitle}
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
              {ui.disclaimerText}
            </p>
          </div>
        </div>
      </div>
    </ToolPage>
  )
}
