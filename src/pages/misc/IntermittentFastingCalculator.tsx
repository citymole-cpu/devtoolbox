import { useEffect, useMemo, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import {
  calculateIntermittentFasting,
  DEFAULT_EATING_START_TIME,
  DEFAULT_FIVE_TWO_DAYS,
  FASTING_PROTOCOL_ORDER,
  FASTING_PROTOCOLS,
  formatLocalDateYYYYMMDD,
  getCurrentTimeHHMM,
  splitDurationMinutes,
  type FastingErrorCode,
  type FastingProtocolId,
  type MetabolicStage,
} from '../../lib/intermittentFastingCalculator'
import {
  AlertCircle,
  Calendar,
  CalendarClock,
  Clock,
  Flame,
  Info,
  Moon,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Utensils,
} from 'lucide-react'

interface FastingPreset {
  id: 'classic_16_8' | 'early_16_8' | 'lean_18_6' | 'warrior_20_4' | 'night_shift_16_8' | 'five_two'
  protocol: FastingProtocolId
  eatingStartTime: string
  fiveTwoDays?: readonly [number, number]
}

const PRESETS: readonly FastingPreset[] = [
  { id: 'classic_16_8', protocol: '16_8', eatingStartTime: '12:00' },
  { id: 'early_16_8', protocol: '16_8', eatingStartTime: '08:00' },
  { id: 'lean_18_6', protocol: '18_6', eatingStartTime: '12:00' },
  { id: 'warrior_20_4', protocol: '20_4', eatingStartTime: '14:00' },
  { id: 'night_shift_16_8', protocol: '16_8', eatingStartTime: '20:00' },
  { id: 'five_two', protocol: '5_2', eatingStartTime: '12:00', fiveTwoDays: [1, 4] },
] as const

const DEFAULT_PRESET = PRESETS[0]

// Monday-first order for weekday selector (1..6, 0)
const WEEKDAY_ORDER = [1, 2, 3, 4, 5, 6, 0] as const

function shiftHHMM(timeStr: string, deltaHours: number): string {
  const m = /^(\d{1,2}):(\d{2})$/.exec(timeStr.trim())
  if (!m) return DEFAULT_EATING_START_TIME
  const hh = Number(m[1])
  const mm = Number(m[2])
  if (!Number.isInteger(hh) || !Number.isInteger(mm) || hh < 0 || hh > 23 || mm < 0 || mm > 59) {
    return DEFAULT_EATING_START_TIME
  }
  const total = (((hh * 60 + mm + deltaHours * 60) % 1440) + 1440) % 1440
  const nextH = String(Math.floor(total / 60)).padStart(2, '0')
  const nextM = String(total % 60).padStart(2, '0')
  return `${nextH}:${nextM}`
}

export default function IntermittentFastingCalculator() {
  const { language } = useI18n()

  const [protocol, setProtocol] = useState<FastingProtocolId>(DEFAULT_PRESET.protocol)
  const [eatingStartTime, setEatingStartTime] = useState<string>(DEFAULT_PRESET.eatingStartTime)
  const [fiveTwoDays, setFiveTwoDays] = useState<readonly [number, number]>(DEFAULT_FIVE_TWO_DAYS)
  const [timeMode, setTimeMode] = useState<'live' | 'custom'>('live')
  const [customTime, setCustomTime] = useState<string>(() => getCurrentTimeHHMM())
  const [nowTick, setNowTick] = useState<Date>(() => new Date())

  useEffect(() => {
    if (timeMode !== 'live') return
    setNowTick(new Date())
    const timer = window.setInterval(() => {
      setNowTick(new Date())
    }, 15_000)
    return () => window.clearInterval(timer)
  }, [timeMode])

  const referenceDate = useMemo(() => formatLocalDateYYYYMMDD(nowTick), [nowTick])
  const liveTimeStr = useMemo(() => getCurrentTimeHHMM(nowTick), [nowTick])

  const result = useMemo(
    () =>
      calculateIntermittentFasting({
        protocol,
        eatingStartTime,
        currentTime: timeMode === 'custom' ? customTime : liveTimeStr,
        referenceDate,
        fiveTwoDays,
        now: nowTick,
      }),
    [protocol, eatingStartTime, timeMode, customTime, liveTimeStr, referenceDate, fiveTwoDays, nowTick]
  )

  const data = result.ok && 'data' in result ? result.data : null
  const errorCode = !result.ok && 'error' in result ? result.error : null

  const ui = useMemo(() => {
    if (language === 'en-US') {
      return {
        disclaimerTitle: 'For Reference Only · Not Medical Advice',
        disclaimerBody:
          'Intermittent fasting is not suitable for everyone. Pregnant or breastfeeding women, people with diabetes or a history of hypoglycemia, individuals with current or past eating disorders, minors (<18), underweight individuals, frail older adults, and anyone taking medications that require food must NOT practice fasting without medical supervision.',
        inputTitle: 'Fasting Schedule Settings',
        presetsLabel: 'Quick Presets',
        presetNames: {
          classic_16_8: '16:8 Classic (12:00–20:00)',
          early_16_8: '16:8 Early (08:00–16:00)',
          lean_18_6: '18:6 Lean (12:00–18:00)',
          warrior_20_4: '20:4 Warrior (14:00–18:00)',
          night_shift_16_8: '16:8 Cross-Midnight (20:00–04:00)',
          five_two: '5:2 Weekly (Mon & Thu)',
        } as Record<FastingPreset['id'], string>,
        reset: 'Reset',
        copyReport: 'Copy Report',
        protocolLabel: 'Fasting Protocol',
        protocolMeta: {
          '16_8': { name: '16:8', sub: '16h Fast · 8h Eat', desc: 'Most popular daily schedule (e.g. skip breakfast)' },
          '18_6': { name: '18:6', sub: '18h Fast · 6h Eat', desc: 'Moderate daily restriction, usually 2 meals' },
          '20_4': { name: '20:4', sub: '20h Fast · 4h Eat', desc: 'Warrior-style narrow daily eating window' },
          omad: { name: 'OMAD 23:1', sub: '23h Fast · 1h Eat', desc: 'One Meal A Day; higher adherence challenge' },
          '5_2': { name: '5:2 Guide', sub: '5 Normal · 2 Low-Cal', desc: '5 normal days + 2 non-consecutive ~500/600 kcal days' },
        } as Record<FastingProtocolId, { name: string; sub: string; desc: string }>,
        eatingStartLabel: 'Eating Window Start Time',
        eatingStartHint: 'Supports windows crossing midnight (e.g. 20:00 → 04:00 next day)',
        fiveTwoDaysLabel: 'Select 2 Non-Consecutive Low-Calorie Days (5:2)',
        fiveTwoDaysHint: 'Standard 5:2 picks 2 non-consecutive days per week (~500 kcal women / ~600 kcal men). Click a day to toggle.',
        consecutiveWarning: 'Tip: Non-consecutive days (e.g. Mon & Thu) are generally easier to sustain than back-to-back days.',
        currentTimeLabel: 'Reference Clock',
        modeLive: 'Live Clock',
        modeCustom: 'Custom Time',
        customTimeHint: 'Test phase transitions at any clock time (e.g. 11:59, 12:00, 00:00)',
        weekdaysShort: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
        weekdaysFull: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
        todayTag: 'Today',
        nextDayTag: '+1d',
        crossMidnightBadge: 'Crosses Midnight',
        phaseEating: 'Eating Window',
        phaseFasting: 'Fasting Window',
        phaseFiveTwoRegular: 'Regular Eating Day',
        phaseFiveTwoRestricted: 'Low-Calorie Fasting Day',
        remainingLabel: 'Time Until Next Phase',
        elapsedLabel: 'Elapsed in Current Phase',
        untilLabel: 'Next switch at',
        tomorrowWord: 'tomorrow',
        todayWord: 'today',
        eatingWindowTitle: 'Daily Eating Window',
        fastingWindowTitle: 'Daily Fasting Window',
        durationHours: (h: number) => `${h}h`,
        formatDur: (h: number, m: number) => `${h}h ${String(m).padStart(2, '0')}m`,
        timeline24hTitle: '24-Hour Daily Cycle (00:00 – 24:00)',
        nowMarker: 'Now',
        fiveTwoCardTitle: '5:2 Intermittent Fasting Guide',
        fiveTwoRules: [
          { title: '5 Regular Days', body: 'Eat normally with balanced protein, fiber, and whole foods — avoid compensatory bingeing.' },
          { title: '2 Restricted Days', body: 'Limit intake to roughly 500 kcal (women) or 600 kcal (men), ideally split across 1–2 high-protein, high-vegetable meals.' },
          { title: 'Non-Consecutive Spacing', body: 'Leave at least 1–2 regular eating days between fasting days (e.g. Monday & Thursday).' },
          { title: 'Hydration & Safety', body: 'Drink plenty of water, unsweetened tea, or black coffee. Stop immediately if dizziness, tremor, or severe fatigue occurs.' },
        ],
        metabolicTitle: 'General Fasting Physiology Stages (Reference)',
        metabolicActiveTag: 'Current Stage',
        metabolicStages: [
          { id: 'fed' as MetabolicStage, range: '0 – 4h', title: 'Fed / Post-Meal', desc: 'Digestion & nutrient absorption; insulin rises then gradually declines.' },
          { id: 'early_fasting' as MetabolicStage, range: '4 – 12h', title: 'Early Fasting', desc: 'Blood glucose stabilizes; body draws down liver glycogen reserves.' },
          { id: 'fat_burning' as MetabolicStage, range: '12 – 18h', title: 'Fat Oxidation Shift', desc: 'Insulin remains low; fatty acid mobilization and mild ketone production increase.' },
          { id: 'deep_fasting' as MetabolicStage, range: '18 – 24h+', title: 'Extended Fasting', desc: 'Higher reliance on fat/ketones and cellular maintenance signaling reported in literature.' },
        ],
        scheduleTitle: 'Next 7-Day Fasting Schedule',
        colDate: 'Date',
        colDay: 'Weekday',
        colType: 'Schedule Type',
        colEating: 'Eating Window',
        colFasting: 'Fasting Window',
        colRatio: 'Fast / Eat',
        colCalorieRef: 'Reference Intake',
        regularIntakeText: 'Normal balanced diet',
        restrictedIntakeText: '~500 kcal (F) / ~600 kcal (M)',
        safetyTitle: 'Who Should NOT Self-Fast & Safety Notes',
        safetyItems: [
          { title: 'Pregnancy & Breastfeeding', desc: 'Higher energy and micronutrient demands make fasting unsafe for mother and baby.' },
          { title: 'Diabetes & Hypoglycemia', desc: 'Especially if taking insulin or sulfonylureas — fasting can trigger dangerous low blood sugar.' },
          { title: 'History of Eating Disorders', desc: 'Time rules and restriction can trigger or worsen disordered eating patterns.' },
          { title: 'Minors, Underweight & Meds', desc: 'Under-18s, BMI < 18.5, frail seniors, or people taking food-dependent medications need physician guidance.' },
        ],
        errors: {
          invalid_protocol: 'Unsupported fasting protocol selected.',
          empty_eating_start_time: 'Please enter an eating window start time.',
          invalid_eating_start_time: 'Eating start time must be valid HH:MM (00:00–23:59).',
          empty_current_time: 'Please enter a valid custom reference time.',
          invalid_current_time: 'Custom reference time must be valid HH:MM (00:00–23:59).',
          invalid_reference_date: 'Invalid reference date.',
          invalid_five_two_days: 'Please choose 2 distinct weekdays for 5:2 fasting.',
        } as Record<FastingErrorCode, string>,
        reportTitle: 'Intermittent Fasting Schedule Report',
        reportDisclaimer:
          'Disclaimer: For reference only, not medical advice. Not for pregnant/breastfeeding women, diabetes/hypoglycemia, eating disorder history, or minors.',
      }
    }

    if (language === 'ja-JP') {
      return {
        disclaimerTitle: '参考目安専用 · 医師の指示に代わるものではありません',
        disclaimerBody:
          '断続的断食（インターミッテントファスティング）はすべての人に適しているわけではありません。妊娠中・授乳中の方、糖尿病や低血糖の既往がある方、摂食障害の既往がある方、18歳未満、低体重、高齢で体力が低下している方、食事と一緒の服薬が必要な方は、自己判断で行わず必ず医師にご相談ください。',
        inputTitle: '断食スケジュール設定',
        presetsLabel: 'クイックプリセット',
        presetNames: {
          classic_16_8: '16:8 定番（12:00–20:00）',
          early_16_8: '16:8 朝型（08:00–16:00）',
          lean_18_6: '18:6 中級（12:00–18:00）',
          warrior_20_4: '20:4 集中（14:00–18:00）',
          night_shift_16_8: '16:8 日付またぎ（20:00–04:00）',
          five_two: '5:2 週間方式（月・木）',
        } as Record<FastingPreset['id'], string>,
        reset: 'リセット',
        copyReport: 'レポートをコピー',
        protocolLabel: '断食プラン',
        protocolMeta: {
          '16_8': { name: '16:8', sub: '16時間断食 · 8時間食事', desc: '最も一般的な毎日型（朝食抜きなど）' },
          '18_6': { name: '18:6', sub: '18時間断食 · 6時間食事', desc: '1日2食中心の中級スケジュール' },
          '20_4': { name: '20:4', sub: '20時間断食 · 4時間食事', desc: '食事時間を4時間に絞るプラン' },
          omad: { name: 'OMAD 23:1', sub: '23時間断食 · 1時間食事', desc: '1日1食プラン（負担が大きいため注意）' },
          '5_2': { name: '5:2 解説', sub: '通常5日 · 低カロリー2日', desc: '週5日は通常食、非連続の2日を約500/600 kcalに制限' },
        } as Record<FastingProtocolId, { name: string; sub: string; desc: string }>,
        eatingStartLabel: '食事ウィンドウ開始時刻',
        eatingStartHint: '日付をまたぐ時間帯にも対応（例: 20:00 → 翌日 04:00）',
        fiveTwoDaysLabel: '5:2 の低カロリー日（非連続の2曜日を選択）',
        fiveTwoDaysHint: '週2日は非連続の曜日を選び、女性約500 kcal・男性約600 kcal程度に抑えます。',
        consecutiveWarning: 'ヒント：連続する曜日よりも月・木など間隔を空けた2日の方が継続しやすくなります。',
        currentTimeLabel: '基準時刻',
        modeLive: '現在時刻（自動）',
        modeCustom: '任意時刻で試算',
        customTimeHint: '境界時刻（例: 11:59、12:00、00:00）でのフェーズ判定を確認できます',
        weekdaysShort: ['日', '月', '火', '水', '木', '金', '土'],
        weekdaysFull: ['日曜日', '月曜日', '火曜日', '水曜日', '木曜日', '金曜日', '土曜日'],
        todayTag: '今日',
        nextDayTag: '翌日',
        crossMidnightBadge: '日付またぎ',
        phaseEating: '食事ウィンドウ中',
        phaseFasting: '断食ウィンドウ中',
        phaseFiveTwoRegular: '通常食事日',
        phaseFiveTwoRestricted: '低カロリー断食日',
        remainingLabel: '次のフェーズまで残り',
        elapsedLabel: '現在のフェーズ経過',
        untilLabel: '次の切替時刻',
        tomorrowWord: '翌日',
        todayWord: '本日',
        eatingWindowTitle: '1日の食事ウィンドウ',
        fastingWindowTitle: '1日の断食ウィンドウ',
        durationHours: (h: number) => `${h}時間`,
        formatDur: (h: number, m: number) => `${h}時間${String(m).padStart(2, '0')}分`,
        timeline24hTitle: '24時間サイクル（00:00 – 24:00）',
        nowMarker: '現在',
        fiveTwoCardTitle: '5:2 ファスティングの基本ルール',
        fiveTwoRules: [
          { title: '通常食 5日間', body: 'たんぱく質・食物繊維を含むバランスの良い通常食を摂り、反動での過食を避けます。' },
          { title: '低カロリー 2日間', body: '女性は約500 kcal、男性は約600 kcalを目安に、1〜2回の消化に良い食事へ分けます。' },
          { title: '非連続で配置', body: '月曜と木曜のように間に通常食日を挟む設定が一般的です。' },
          { title: '水分補給と中止判断', body: '水・無糖茶・ブラックコーヒー等で水分を補給し、めまいや強い倦怠感があれば直ちに中止してください。' },
        ],
        metabolicTitle: '断食時間の一般的な生理段階（参考）',
        metabolicActiveTag: '現在の目安',
        metabolicStages: [
          { id: 'fed' as MetabolicStage, range: '0 – 4時間', title: '食後・消化期', desc: '栄養吸収が行われ、血糖値・インスリンが上昇した後に緩やかに低下します。' },
          { id: 'early_fasting' as MetabolicStage, range: '4 – 12時間', title: '断食初期', desc: '血糖値が落ち着き、肝臓のグリコーゲン分解によるエネルギー供給へ移行します。' },
          { id: 'fat_burning' as MetabolicStage, range: '12 – 18時間', title: '脂肪利用の増加', desc: 'インスリンが低水準となり、脂肪分解や軽度のケトン体産生が増え始めます。' },
          { id: 'deep_fasting' as MetabolicStage, range: '18 – 24時間+', title: '延長断食期', desc: '脂質・ケトン体利用がさらに進み、細胞維持機構に関する研究知見が報告される時間帯です。' },
        ],
        scheduleTitle: '今後7日間のスケジュール',
        colDate: '日付',
        colDay: '曜日',
        colType: '区分',
        colEating: '食事時間帯',
        colFasting: '断食時間帯',
        colRatio: '断食 / 食事',
        colCalorieRef: '摂取目安',
        regularIntakeText: '通常のバランス食',
        restrictedIntakeText: '約500 kcal（女性）/ 約600 kcal（男性）',
        safetyTitle: '自己判断で断食してはいけない方・注意事項',
        safetyItems: [
          { title: '妊娠中・授乳中', desc: '母体と胎児・乳児に十分な栄養が必要なため断食は推奨されません。' },
          { title: '糖尿病・低血糖の傾向', desc: 'インスリンや経口血糖降下薬を使用中の場合、重篤な低血糖を招く恐れがあります。' },
          { title: '摂食障害の既往', desc: '時間制限や食事制限が過食・拒食の再発トリガーになる場合があります。' },
          { title: '未成年・低体重・服薬中', desc: '18歳未満、BMI 18.5未満、高齢で虚弱な方、食後服薬が必要な方は必ず医師に相談してください。' },
        ],
        errors: {
          invalid_protocol: '未対応の断食プランです。',
          empty_eating_start_time: '食事ウィンドウの開始時刻を入力してください。',
          invalid_eating_start_time: '開始時刻は HH:MM（00:00〜23:59）で入力してください。',
          empty_current_time: '基準時刻を入力してください。',
          invalid_current_time: '基準時刻は HH:MM（00:00〜23:59）で入力してください。',
          invalid_reference_date: '基準日が正しくありません。',
          invalid_five_two_days: '5:2 プランでは異なる2つの曜日を選択してください。',
        } as Record<FastingErrorCode, string>,
        reportTitle: '間欠的ファスティング 時間表レポート',
        reportDisclaimer:
          '注記：参考目安であり医学的助言ではありません。妊娠中・授乳中、糖尿病・低血糖、摂食障害の既往、未成年は自己判断で実施しないでください。',
      }
    }

    return {
      disclaimerTitle: '仅供参考 · 不应替代医生建议 · 特殊人群请勿自行断食',
      disclaimerBody:
        '间歇性断食并非适合所有人。孕妇及哺乳期女性、糖尿病患者（尤其使用胰岛素/降糖药者）及低血糖史人群、进食障碍史人群、18 岁以下未成年人、体重过轻（BMI < 18.5）、高龄体弱者及需随餐服药人群，不应自行断食；本工具仅作时间规划与科普参考。',
      inputTitle: '断食方案与时间设置',
      presetsLabel: '快捷预设',
      presetNames: {
        classic_16_8: '16:8 经典（12:00–20:00）',
        early_16_8: '16:8 早吃早停（08:00–16:00）',
        lean_18_6: '18:6 进阶（12:00–18:00）',
        warrior_20_4: '20:4 紧凑窗口（14:00–18:00）',
        night_shift_16_8: '16:8 跨午夜窗口（20:00–04:00）',
        five_two: '5:2 轻断食（周一/周四）',
      } as Record<FastingPreset['id'], string>,
      reset: '重置',
      copyReport: '复制报告',
      protocolLabel: '选择断食方案',
      protocolMeta: {
        '16_8': { name: '16:8', sub: '16 小时断食 · 8 小时进食', desc: '最常见入门方案（如不吃早餐 12:00–20:00）' },
        '18_6': { name: '18:6', sub: '18 小时断食 · 6 小时进食', desc: '中阶日内限时进食，通常安排两餐' },
        '20_4': { name: '20:4', sub: '20 小时断食 · 4 小时进食', desc: '紧凑进食窗口（Warrior Diet 类模式）' },
        omad: { name: 'OMAD 23:1', sub: '23 小时断食 · 1 小时进食', desc: '每日一餐模式，执行难度较高、注意营养充足' },
        '5_2': { name: '5:2 说明', sub: '5 天正常 · 2 天轻断食', desc: '每周 5 天正常均衡饮食 + 非连续 2 天低热量日（女 ~500 / 男 ~600 kcal）' },
      } as Record<FastingProtocolId, { name: string; sub: string; desc: string }>,
      eatingStartLabel: '进食窗口开始时间',
      eatingStartHint: '支持跨午夜进食窗口（如 20:00 开始，16:8 次日 04:00 结束）',
      fiveTwoDaysLabel: '选择每周 2 个非连续低热量轻断食日（5:2）',
      fiveTwoDaysHint: '建议选择间隔开的 2 天（如周一与周四），低热量日女性约 500 kcal、男性约 600 kcal。',
      consecutiveWarning: '提示：建议避免连续两天低热量，隔天安排（如周一/周四）更容易坚持。',
      currentTimeLabel: '当前判定时刻',
      modeLive: '实时当前时间',
      modeCustom: '自定义时刻模拟',
      customTimeHint: '可输入任意时刻（如 11:59、12:00、00:00）验证阶段边界与跨午夜判定',
      weekdaysShort: ['周日', '周一', '周二', '周三', '周四', '周五', '周六'],
      weekdaysFull: ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'],
      todayTag: '今天',
      nextDayTag: '次日',
      crossMidnightBadge: '跨午夜窗口',
      phaseEating: '当前处于：进食窗口',
      phaseFasting: '当前处于：断食窗口',
      phaseFiveTwoRegular: '今日类型：正常均衡饮食日',
      phaseFiveTwoRestricted: '今日类型：5:2 低热量轻断食日',
      remainingLabel: '距下一阶段剩余时间',
      elapsedLabel: '本阶段已持续',
      untilLabel: '下一阶段切换',
      tomorrowWord: '次日',
      todayWord: '今日',
      eatingWindowTitle: '每日进食窗口',
      fastingWindowTitle: '每日断食窗口',
      durationHours: (h: number) => `${h} 小时`,
      formatDur: (h: number, m: number) => `${h} 小时 ${String(m).padStart(2, '0')} 分钟`,
      timeline24hTitle: '当日 24 小时时间轴（00:00 – 24:00）',
      nowMarker: '当前',
      fiveTwoCardTitle: '5:2 轻断食方案说明与执行要点',
      fiveTwoRules: [
        { title: '5 天正常饮食', body: '保持蛋白质、膳食纤维与微量营养素充足的日常饮食，切勿在正常日暴饮暴食补偿。' },
        { title: '2 天低热量日', body: '女性约 500 kcal、男性约 600 kcal，可集中为 1–2 餐（优选高蛋白、非淀粉类蔬菜）。' },
        { title: '非连续日间隔', body: '尽量错开安排（如周一、周四或周二、周五），避免连续两日能量过低。' },
        { title: '饮水与不适即停', body: '断食期间足量饮水（白水、无糖茶或黑咖啡），若出现头晕、心悸、冷汗等立即进食并停止。' },
      ],
      metabolicTitle: '断食阶段生理变化科普参考',
      metabolicActiveTag: '当前所处阶段',
      metabolicStages: [
        { id: 'fed' as MetabolicStage, range: '0 – 4 小时', title: '进食与消化吸收期', desc: '食物消化吸收、血糖与胰岛素水平上升后逐步回落。' },
        { id: 'early_fasting' as MetabolicStage, range: '4 – 12 小时', title: '断食早期（糖原供能）', desc: '血糖趋稳，机体逐步消耗肝脏储存的糖原维持能量。' },
        { id: 'fat_burning' as MetabolicStage, range: '12 – 18 小时', title: '脂肪动员增强期', desc: '胰岛素处于较低水平，脂肪酸氧化与轻度酮体生成逐步增加。' },
        { id: 'deep_fasting' as MetabolicStage, range: '18 – 24 小时+', title: '深度断食期', desc: '脂肪与酮体供能占比升高，文献常在此区间讨论细胞自噬等适应性通路。' },
      ],
      scheduleTitle: '未来 7 天断食时间表',
      colDate: '日期',
      colDay: '星期',
      colType: '当日安排',
      colEating: '进食时段',
      colFasting: '断食时段',
      colRatio: '断食 / 进食',
      colCalorieRef: '热量参考',
      regularIntakeText: '正常均衡饮食',
      restrictedIntakeText: '女 ~500 kcal / 男 ~600 kcal',
      safetyTitle: '严禁自行断食的特殊人群与安全提醒',
      safetyItems: [
        { title: '孕妇与哺乳期女性', desc: '孕期与哺乳期对能量、蛋白质和微量营养素需求极高，不应进行任何断食限制。' },
        { title: '糖尿病与低血糖史人群', desc: '尤其是注射胰岛素或服用磺脲类等降糖药者，断食可能诱发严重低血糖危象。' },
        { title: '进食障碍史人群', desc: '曾患或现患神经性厌食、贪食或暴食症者，严格限时进食可能诱发复发或心理负担。' },
        { title: '未成年人、低体重与随餐服药者', desc: '18 岁以下处于生长发育期、BMI < 18.5、高龄体弱或服用需随餐药物者须遵医嘱。' },
      ],
      errors: {
        invalid_protocol: '不支持的断食方案。',
        empty_eating_start_time: '请输入进食窗口开始时间。',
        invalid_eating_start_time: '进食开始时间格式无效，请输入有效时间（00:00–23:59）。',
        empty_current_time: '请输入有效的自定义当前时间。',
        invalid_current_time: '自定义当前时间格式无效，请输入有效时间（00:00–23:59）。',
        invalid_reference_date: '参考日期无效。',
        invalid_five_two_days: '5:2 方案需选择 2 个不同的星期日期。',
      } as Record<FastingErrorCode, string>,
      reportTitle: '间歇性断食时间表报告',
      reportDisclaimer:
        '免责声明：仅供参考，不能替代医生或营养师建议；孕妇、糖尿病/低血糖、进食障碍史及未成年人等特殊人群不应自行断食。',
    }
  }, [language])

  const applyPreset = (p: FastingPreset) => {
    setProtocol(p.protocol)
    setEatingStartTime(p.eatingStartTime)
    if (p.fiveTwoDays) {
      setFiveTwoDays(p.fiveTwoDays)
    }
  }

  const handleReset = () => {
    applyPreset(DEFAULT_PRESET)
    setFiveTwoDays(DEFAULT_FIVE_TWO_DAYS)
    setTimeMode('live')
  }

  const toggleFiveTwoDay = (day: number) => {
    if (fiveTwoDays.includes(day)) return
    const next: [number, number] = [fiveTwoDays[1], day]
    next.sort((a, b) => a - b)
    setFiveTwoDays(next)
  }

  const isConsecutiveFiveTwo = useMemo(() => {
    const [a, b] = fiveTwoDays
    const diff = Math.abs(a - b)
    return diff === 1 || diff === 6
  }, [fiveTwoDays])

  const reportText = useMemo(() => {
    if (!data) return ''
    const rem = splitDurationMinutes(data.remainingMinutesToNextPhase)
    const elapsed = splitDurationMinutes(data.elapsedMinutesInPhase)
    const lines = [
      ui.reportTitle,
      `------------------------------`,
      `${ui.protocolLabel}: ${ui.protocolMeta[data.protocol.id].name} (${ui.protocolMeta[data.protocol.id].sub})`,
      `${ui.currentTimeLabel}: ${data.referenceDate} ${data.currentTime.formatted}`,
    ]

    if (data.protocol.kind === 'daily') {
      const eatSuffix = data.eatingEndDayOffset === 1 ? ` (${ui.nextDayTag})` : ''
      const fastSuffix = data.fastingEndDayOffset === 1 ? ` (${ui.nextDayTag})` : ''
      const nextSuffix = data.nextTransitionDayOffset === 1 ? ui.tomorrowWord : ui.todayWord
      lines.push(
        `${ui.eatingWindowTitle}: ${data.eatingStart.formatted} - ${data.eatingEnd.formatted}${eatSuffix}`,
        `${ui.fastingWindowTitle}: ${data.fastingStart.formatted} - ${data.fastingEnd.formatted}${fastSuffix}`,
        `${data.currentPhase === 'eating' ? ui.phaseEating : ui.phaseFasting} (${data.phaseProgressPct.toFixed(1)}%)`,
        `${ui.elapsedLabel}: ${ui.formatDur(elapsed.hours, elapsed.minutes)}`,
        `${ui.remainingLabel}: ${ui.formatDur(rem.hours, rem.minutes)} (${ui.untilLabel}: ${nextSuffix} ${data.nextTransitionTime.formatted})`,
        ``,
        `${ui.scheduleTitle}:`
      )
      for (const row of data.schedule7Days) {
        const eatStr = `${row.eatingStart}-${row.eatingEnd}${row.eatingEndNextDay ? `(${ui.nextDayTag})` : ''}`
        const fastStr = `${row.fastingStart}-${row.fastingEnd}${row.fastingEndNextDay ? `(${ui.nextDayTag})` : ''}`
        lines.push(
          `  ${row.dateStr} ${ui.weekdaysShort[row.weekday]} | ${ui.colEating}: ${eatStr} | ${ui.colFasting}: ${fastStr}`
        )
      }
    } else {
      const restrictedNames = data.fiveTwoDays.map(d => ui.weekdaysShort[d]).join(' / ')
      lines.push(
        `${ui.fiveTwoDaysLabel}: ${restrictedNames}`,
        `${data.todayFiveTwoType === 'restricted' ? ui.phaseFiveTwoRestricted : ui.phaseFiveTwoRegular}`,
        `${ui.remainingLabel}: ${ui.formatDur(rem.hours, rem.minutes)} (${ui.untilLabel}: ${ui.tomorrowWord} 00:00)`,
        ``,
        `${ui.scheduleTitle}:`
      )
      for (const row of data.schedule7Days) {
        const label =
          row.dayType === 'restricted'
            ? `${ui.phaseFiveTwoRestricted} (${ui.restrictedIntakeText})`
            : `${ui.phaseFiveTwoRegular} (${ui.regularIntakeText})`
        lines.push(`  ${row.dateStr} ${ui.weekdaysShort[row.weekday]} | ${label}`)
      }
    }

    lines.push(`------------------------------`, ui.reportDisclaimer)
    return lines.join('\n')
  }, [data, ui])

  // Build 24h bar segments (0..1440) for daily TRF
  const timelineSegments = useMemo(() => {
    if (!data || data.protocol.kind !== 'daily') return []
    const eatStart = data.eatingStart.totalMinutes
    const eatDur = data.protocol.eatingHours * 60
    const rawEatEnd = eatStart + eatDur
    const segments: Array<{ startMin: number; endMin: number; phase: 'eating' | 'fasting' }> = []

    if (rawEatEnd <= 1440) {
      if (eatStart > 0) segments.push({ startMin: 0, endMin: eatStart, phase: 'fasting' })
      segments.push({ startMin: eatStart, endMin: rawEatEnd, phase: 'eating' })
      if (rawEatEnd < 1440) segments.push({ startMin: rawEatEnd, endMin: 1440, phase: 'fasting' })
    } else {
      const wrappedEnd = rawEatEnd - 1440
      segments.push({ startMin: 0, endMin: wrappedEnd, phase: 'eating' })
      if (wrappedEnd < eatStart) {
        segments.push({ startMin: wrappedEnd, endMin: eatStart, phase: 'fasting' })
      }
      segments.push({ startMin: eatStart, endMin: 1440, phase: 'eating' })
    }
    return segments
  }, [data])

  const remDuration = data ? splitDurationMinutes(data.remainingMinutesToNextPhase) : { hours: 0, minutes: 0 }
  const elapsedDuration = data ? splitDurationMinutes(data.elapsedMinutesInPhase) : { hours: 0, minutes: 0 }

  return (
    <ToolPage>
      <div className="space-y-6">
        {/* Safety Disclaimer Banner */}
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 dark:border-amber-800/80 bg-amber-50/80 dark:bg-amber-950/30 p-4 text-sm text-amber-900 dark:text-amber-200">
          <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-semibold">{ui.disclaimerTitle}</div>
            <p className="text-xs sm:text-sm leading-relaxed text-amber-800/90 dark:text-amber-200/90">
              {ui.disclaimerBody}
            </p>
          </div>
        </div>

        {/* Input Card */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CalendarClock className="w-5 h-5 text-brand-500" />
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {ui.inputTitle}
              </h2>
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
          </div>

          {/* Quick Presets */}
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

          {/* Protocol Selector */}
          <div className="space-y-2">
            <label className="block text-xs font-medium text-gray-600 dark:text-gray-400">
              {ui.protocolLabel}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {FASTING_PROTOCOL_ORDER.map(id => {
                const active = protocol === id
                const meta = ui.protocolMeta[id]
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setProtocol(id)}
                    className={`text-left rounded-xl p-3 border transition-colors ${
                      active
                        ? 'border-brand-500 bg-brand-50/80 dark:bg-brand-950/40 text-brand-900 dark:text-brand-100'
                        : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/40 text-gray-800 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold">{meta.name}</span>
                      <span
                        className={`text-[11px] font-medium px-1.5 py-0.5 rounded ${
                          active
                            ? 'bg-brand-100 dark:bg-brand-900/60 text-brand-700 dark:text-brand-300'
                            : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
                        }`}
                      >
                        {FASTING_PROTOCOLS[id].kind === 'daily'
                          ? `${FASTING_PROTOCOLS[id].fastingHours}:${FASTING_PROTOCOLS[id].eatingHours}`
                          : '5:2'}
                      </span>
                    </div>
                    <div className="mt-1 text-xs font-medium text-gray-600 dark:text-gray-400">
                      {meta.sub}
                    </div>
                    <div className="mt-1 text-[11px] leading-snug text-gray-500 dark:text-gray-400">
                      {meta.desc}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Time Controls */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {protocol !== '5_2' ? (
              <div className="space-y-1.5">
                <label
                  htmlFor="if-eating-start-input"
                  className="block text-sm font-medium text-gray-700 dark:text-gray-300"
                >
                  {ui.eatingStartLabel}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="if-eating-start-input"
                    type="time"
                    value={eatingStartTime}
                    onChange={e => setEatingStartTime(e.target.value)}
                    className="input-field font-mono flex-1"
                  />
                  <button
                    type="button"
                    onClick={() => setEatingStartTime(prev => shiftHHMM(prev, -1))}
                    className="px-2.5 py-2 rounded-lg text-xs font-mono font-medium border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 hover:border-brand-400 transition-colors"
                  >
                    -1h
                  </button>
                  <button
                    type="button"
                    onClick={() => setEatingStartTime(prev => shiftHHMM(prev, 1))}
                    className="px-2.5 py-2 rounded-lg text-xs font-mono font-medium border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 hover:border-brand-400 transition-colors"
                  >
                    +1h
                  </button>
                </div>
                <p className="text-xs text-gray-400">{ui.eatingStartHint}</p>
              </div>
            ) : (
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  {ui.fiveTwoDaysLabel}
                </label>
                <div className="grid grid-cols-7 gap-1.5">
                  {WEEKDAY_ORDER.map(day => {
                    const selected = fiveTwoDays.includes(day)
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleFiveTwoDay(day)}
                        className={`py-2 rounded-lg text-xs font-medium border transition-colors ${
                          selected
                            ? 'border-brand-500 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300'
                            : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/40 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                        }`}
                      >
                        {ui.weekdaysShort[day]}
                      </button>
                    )
                  })}
                </div>
                <p className="text-xs text-gray-400">{ui.fiveTwoDaysHint}</p>
                {isConsecutiveFiveTwo && (
                  <p className="text-xs text-amber-600 dark:text-amber-400">
                    {ui.consecutiveWarning}
                  </p>
                )}
              </div>
            )}

            {/* Reference Clock */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="if-custom-time-input"
                  className="block text-sm font-medium text-gray-700 dark:text-gray-300"
                >
                  {ui.currentTimeLabel}
                </label>
                <div className="inline-flex rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden text-xs">
                  <button
                    type="button"
                    onClick={() => setTimeMode('live')}
                    className={`px-2.5 py-1 font-medium transition-colors ${
                      timeMode === 'live'
                        ? 'bg-brand-500 text-white'
                        : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                    }`}
                  >
                    {ui.modeLive}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCustomTime(liveTimeStr)
                      setTimeMode('custom')
                    }}
                    className={`px-2.5 py-1 font-medium transition-colors ${
                      timeMode === 'custom'
                        ? 'bg-brand-500 text-white'
                        : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300'
                    }`}
                  >
                    {ui.modeCustom}
                  </button>
                </div>
              </div>

              {timeMode === 'live' ? (
                <div className="input-field font-mono flex items-center justify-between bg-gray-50 dark:bg-gray-800/60">
                  <span className="text-gray-900 dark:text-gray-100 font-semibold">
                    {referenceDate} · {liveTimeStr}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    Live
                  </span>
                </div>
              ) : (
                <input
                  id="if-custom-time-input"
                  type="time"
                  value={customTime}
                  onChange={e => setCustomTime(e.target.value)}
                  className="input-field font-mono"
                />
              )}
              <p className="text-xs text-gray-400">{ui.customTimeHint}</p>
            </div>
          </div>

          {/* Error Banner */}
          {errorCode && (
            <div className="flex items-center gap-2 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-sm text-red-700 dark:text-red-300">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{ui.errors[errorCode]}</span>
            </div>
          )}
        </section>

        {/* Results */}
        {data && (
          <>
            {/* Primary Status & Windows Card */}
            <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {data.currentPhase === 'eating' ? (
                    <Utensils className="w-5 h-5 text-emerald-500" />
                  ) : (
                    <Moon className="w-5 h-5 text-indigo-500" />
                  )}
                  <span
                    className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${
                      data.currentPhase === 'eating'
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800'
                        : 'bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-900/40 dark:text-indigo-300 dark:border-indigo-800'
                    }`}
                  >
                    {data.protocol.kind === 'daily'
                      ? data.currentPhase === 'eating'
                        ? ui.phaseEating
                        : ui.phaseFasting
                      : data.todayFiveTwoType === 'restricted'
                        ? ui.phaseFiveTwoRestricted
                        : ui.phaseFiveTwoRegular}
                  </span>
                  {data.protocol.kind === 'daily' && data.eatingCrossesMidnight && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                      {ui.crossMidnightBadge}
                    </span>
                  )}
                </div>
                <div className="text-xs font-mono text-gray-500 dark:text-gray-400">
                  {data.referenceDate} · {data.currentTime.formatted}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Countdown Card */}
                <div
                  className={`rounded-xl border p-4 flex flex-col justify-between ${
                    data.currentPhase === 'eating'
                      ? 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/60 dark:bg-emerald-950/25'
                      : 'border-indigo-200 dark:border-indigo-800/70 bg-indigo-50/60 dark:bg-indigo-950/25'
                  }`}
                >
                  <div className="text-xs font-medium text-gray-600 dark:text-gray-300">
                    {ui.remainingLabel}
                  </div>
                  <div className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight font-mono text-gray-900 dark:text-gray-100">
                    {ui.formatDur(remDuration.hours, remDuration.minutes)}
                  </div>
                  <div className="mt-3 space-y-1.5">
                    <div className="h-2 w-full rounded-full bg-gray-200 dark:bg-gray-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          data.currentPhase === 'eating' ? 'bg-emerald-500' : 'bg-indigo-500'
                        }`}
                        style={{ width: `${Math.min(100, Math.max(0, data.phaseProgressPct))}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400">
                      <span>
                        {ui.elapsedLabel}: {ui.formatDur(elapsedDuration.hours, elapsedDuration.minutes)}
                      </span>
                      <span className="font-mono font-semibold">{data.phaseProgressPct.toFixed(1)}%</span>
                    </div>
                    <div className="text-xs text-gray-600 dark:text-gray-300">
                      {ui.untilLabel}:{' '}
                      <span className="font-mono font-semibold">
                        {data.nextTransitionDayOffset === 1 ? ui.tomorrowWord : ui.todayWord}{' '}
                        {data.nextTransitionTime.formatted}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Window Cards */}
                {data.protocol.kind === 'daily' ? (
                  <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-4 flex flex-col justify-between">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                          <Utensils className="w-3.5 h-3.5" />
                          {ui.eatingWindowTitle}
                        </span>
                        <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                          {ui.durationHours(data.protocol.eatingHours)}
                        </span>
                      </div>
                      <div className="mt-3 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                        {data.eatingStart.formatted} – {data.eatingEnd.formatted}
                        {data.eatingEndDayOffset === 1 && (
                          <span className="ml-1.5 align-middle text-xs font-sans font-semibold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300">
                            {ui.nextDayTag}
                          </span>
                        )}
                      </div>
                      <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                        {ui.protocolMeta[data.protocol.id].desc}
                      </div>
                    </div>

                    <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-4 flex flex-col justify-between">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                          <Moon className="w-3.5 h-3.5" />
                          {ui.fastingWindowTitle}
                        </span>
                        <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                          {ui.durationHours(data.protocol.fastingHours)}
                        </span>
                      </div>
                      <div className="mt-3 text-2xl font-bold font-mono text-gray-900 dark:text-gray-100">
                        {data.fastingStart.formatted} – {data.fastingEnd.formatted}
                        {data.fastingEndDayOffset === 1 && (
                          <span className="ml-1.5 align-middle text-xs font-sans font-semibold px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-300">
                            {ui.nextDayTag}
                          </span>
                        )}
                      </div>
                      <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                        {ui.protocolMeta[data.protocol.id].sub}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="lg:col-span-2 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 p-4 space-y-3">
                    <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
                      <Info className="w-4 h-4 text-brand-500" />
                      <span>{ui.fiveTwoCardTitle}</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {ui.fiveTwoRules.map(rule => (
                        <div
                          key={rule.title}
                          className="rounded-lg border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900/60 p-3 space-y-1"
                        >
                          <div className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                            {rule.title}
                          </div>
                          <p className="text-xs leading-relaxed text-gray-600 dark:text-gray-400">
                            {rule.body}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* 24h Timeline Bar (Daily TRF) */}
              {data.protocol.kind === 'daily' && (
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Clock className="w-3.5 h-3.5" />
                      {ui.timeline24hTitle}
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                        {ui.phaseEating.replace(/^.*[:：]\s*/, '')}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-sm bg-indigo-500" />
                        {ui.phaseFasting.replace(/^.*[:：]\s*/, '')}
                      </span>
                    </div>
                  </div>
                  <div className="relative pt-2 pb-5">
                    <div className="h-4 w-full rounded-full overflow-hidden flex border border-gray-200 dark:border-gray-700">
                      {timelineSegments.map((seg, idx) => {
                        const widthPct = ((seg.endMin - seg.startMin) / 1440) * 100
                        return (
                          <div
                            key={`${seg.phase}-${idx}`}
                            style={{ width: `${widthPct}%` }}
                            className={seg.phase === 'eating' ? 'bg-emerald-500' : 'bg-indigo-500/85'}
                            title={`${String(Math.floor(seg.startMin / 60)).padStart(2, '0')}:${String(seg.startMin % 60).padStart(2, '0')} - ${String(Math.floor(seg.endMin / 60)).padStart(2, '0')}:${String(seg.endMin % 60).padStart(2, '0')}`}
                          />
                        )
                      })}
                    </div>
                    <div
                      className="absolute top-0.5 -translate-x-1/2 flex flex-col items-center pointer-events-none"
                      style={{ left: `${(data.currentTime.totalMinutes / 1440) * 100}%` }}
                    >
                      <div className="w-3.5 h-3.5 rounded-full bg-white dark:bg-gray-950 border-2 border-gray-900 dark:border-white shadow" />
                      <span className="mt-1 px-1.5 py-0.5 rounded bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 text-[10px] font-mono font-semibold whitespace-nowrap">
                        {ui.nowMarker} {data.currentTime.formatted}
                      </span>
                    </div>
                    <div className="flex justify-between text-[10px] font-mono text-gray-400 mt-1.5">
                      <span>00:00</span>
                      <span>06:00</span>
                      <span>12:00</span>
                      <span>18:00</span>
                      <span>24:00</span>
                    </div>
                  </div>
                </div>
              )}
            </section>

            {/* Metabolic Stage Reference (Daily TRF) */}
            {data.protocol.kind === 'daily' && (
              <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-4">
                <div className="flex items-center gap-2">
                  <Flame className="w-5 h-5 text-brand-500" />
                  <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                    {ui.metabolicTitle}
                  </h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {ui.metabolicStages.map(stage => {
                    const isActive = data.metabolicStage === stage.id
                    return (
                      <div
                        key={stage.id}
                        className={`rounded-xl border p-3.5 space-y-1.5 transition-colors ${
                          isActive
                            ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/30'
                            : 'border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-mono font-semibold text-brand-600 dark:text-brand-400">
                            {stage.range}
                          </span>
                          {isActive && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-brand-500 text-white">
                              {ui.metabolicActiveTag}
                            </span>
                          )}
                        </div>
                        <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                          {stage.title}
                        </div>
                        <p className="text-xs leading-relaxed text-gray-600 dark:text-gray-400">
                          {stage.desc}
                        </p>
                      </div>
                    )
                  })}
                </div>
              </section>
            )}

            {/* 7-Day Schedule Table */}
            <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-4">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-brand-500" />
                <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                  {ui.scheduleTitle}
                </h2>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400">
                      <th className="py-2.5 pr-4 font-medium">{ui.colDate}</th>
                      <th className="py-2.5 pr-4 font-medium">{ui.colDay}</th>
                      {data.protocol.kind === 'daily' ? (
                        <>
                          <th className="py-2.5 pr-4 font-medium">{ui.colEating}</th>
                          <th className="py-2.5 pr-4 font-medium">{ui.colFasting}</th>
                          <th className="py-2.5 font-medium">{ui.colRatio}</th>
                        </>
                      ) : (
                        <>
                          <th className="py-2.5 pr-4 font-medium">{ui.colType}</th>
                          <th className="py-2.5 font-medium">{ui.colCalorieRef}</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800/70">
                    {data.schedule7Days.map(row => (
                      <tr
                        key={row.dateStr}
                        className={
                          row.isToday
                            ? 'bg-brand-50/50 dark:bg-brand-950/20 font-medium'
                            : row.dayType === 'restricted'
                              ? 'bg-amber-50/40 dark:bg-amber-950/15'
                              : ''
                        }
                      >
                        <td className="py-2.5 pr-4 font-mono text-gray-900 dark:text-gray-100 whitespace-nowrap">
                          {row.dateStr}
                          {row.isToday && (
                            <span className="ml-2 px-1.5 py-0.5 rounded text-[10px] font-sans font-semibold bg-brand-100 text-brand-700 dark:bg-brand-900/50 dark:text-brand-300">
                              {ui.todayTag}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 pr-4 text-gray-700 dark:text-gray-300 whitespace-nowrap">
                          {ui.weekdaysFull[row.weekday]}
                        </td>
                        {data.protocol.kind === 'daily' ? (
                          <>
                            <td className="py-2.5 pr-4 font-mono text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
                              {row.eatingStart} – {row.eatingEnd}
                              {row.eatingEndNextDay && (
                                <span className="ml-1.5 px-1.5 py-0.5 rounded text-[10px] font-sans bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                                  {ui.nextDayTag}
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 pr-4 font-mono text-indigo-700 dark:text-indigo-300 whitespace-nowrap">
                              {row.fastingStart} – {row.fastingEnd}
                              {row.fastingEndNextDay && (
                                <span className="ml-1.5 px-1.5 py-0.5 rounded text-[10px] font-sans bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-300">
                                  {ui.nextDayTag}
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 font-mono text-gray-600 dark:text-gray-400 whitespace-nowrap">
                              {row.fastingHours}h / {row.eatingHours}h
                            </td>
                          </>
                        ) : (
                          <>
                            <td className="py-2.5 pr-4 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                  row.dayType === 'restricted'
                                    ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300'
                                    : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                                }`}
                              >
                                {row.dayType === 'restricted'
                                  ? ui.phaseFiveTwoRestricted
                                  : ui.phaseFiveTwoRegular}
                              </span>
                            </td>
                            <td className="py-2.5 text-gray-600 dark:text-gray-400">
                              {row.dayType === 'restricted'
                                ? ui.restrictedIntakeText
                                : ui.regularIntakeText}
                            </td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        {/* Special Populations & Safety Card */}
        <section className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-amber-500" />
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
              {ui.safetyTitle}
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {ui.safetyItems.map(item => (
              <div
                key={item.title}
                className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-800/40 p-3.5 space-y-1"
              >
                <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                  {item.title}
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
