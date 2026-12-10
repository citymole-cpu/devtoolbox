import { useEffect, useMemo, useRef, useState } from 'react'
import { ToolPage } from '../../components/ToolPage'
import { CopyButton } from '../../components/CopyButton'
import { useI18n } from '../../components/I18nProvider'
import type { Language } from '../../lib/i18n'
import {
  BUILTIN_WORLD_CLOCK_CITIES,
  DEFAULT_CITY_TIMEZONES,
  convertCityTimeToLocal,
  convertLocalTimeToCity,
  detectLocalTimeZone,
  findBestMeetingWindows,
  getAllAvailableTimeZones,
  getCityClockSnapshot,
  getCityCountryName,
  getCityDisplayName,
  getTimeZoneParts,
  zonedWallTimeToDate,
  type CityClockSnapshot,
  type CityRegion,
  type SlotWorkStatus,
  type WorldClockCity,
} from '../../lib/worldClock'
import {
  ArrowLeftRight,
  Briefcase,
  Calendar,
  ChevronDown,
  Clock,
  Globe,
  Moon,
  Plus,
  Radio,
  RotateCcw,
  Search,
  Sparkles,
  Sun,
  Trash2,
  Users,
} from 'lucide-react'

interface WorldClockUiText {
  localClockBadge: string
  liveBadge: string
  previewBadge: string
  backToLive: string
  format24h: string
  format12h: string
  sliderTitle: string
  sliderHint: string
  dateLabel: string
  prevHour: string
  nextHour: string
  addCityBtn: string
  searchCityPh: string
  builtinGroup: string
  ianaGroup: string
  noMatch: string
  alreadyAdded: string
  presetDefault: string
  presetAll24: string
  regionAll: string
  regions: Record<Exclude<CityRegion, 'other'>, string>
  citiesCount: (count: number) => string
  dayLabel: string
  nightLabel: string
  workingLabel: string
  offWorkLabel: string
  dstBadge: string
  yesterdayBadge: string
  tomorrowBadge: string
  removeCity: string
  emptyCities: string
  meetingTitle: string
  meetingSubtitle: string
  meetingParticipants: string
  meetingMinHint: string
  meetingPerfectTitle: string
  meetingCompromiseTitle: string
  meetingNoPerfectDesc: string
  meetingTimelineTitle: string
  meetingTimelineHint: string
  meetingClickToPreview: string
  statusWorking: string
  statusExtended: string
  statusNight: string
  converterTitle: string
  converterDesc: string
  directionCityToLocal: string
  directionLocalToCity: string
  selectCityLabel: string
  inputDateTimeLabel: string
  localTimezoneLabel: string
  convertedResultLabel: string
  dstGapWarning: string
  invalidInputWarning: string
}

const UI_TEXT: Record<Language, WorldClockUiText> = {
  'zh-CN': {
    localClockBadge: '本地时钟',
    liveBadge: '实时走秒',
    previewBadge: '滑块预览中',
    backToLive: '回到实时',
    format24h: '24 小时制',
    format12h: '12 小时制',
    sliderTitle: '时间滑块 · 拖动查看任意时刻全球时间',
    sliderHint: '拖动滑块或切换日期，所有城市卡片将同步到该时刻',
    dateLabel: '参考日期',
    prevHour: '-1 小时',
    nextHour: '+1 小时',
    addCityBtn: '添加城市 / 时区',
    searchCityPh: '搜索城市名、国家或 IANA 时区（如 Tokyo、Europe/Zurich）...',
    builtinGroup: '常用 24 城市',
    ianaGroup: '全部 IANA 时区',
    noMatch: '未找到匹配的城市或时区',
    alreadyAdded: '已添加',
    presetDefault: '常用 9 城',
    presetAll24: '全部 24 城',
    regionAll: '全部',
    regions: {
      asia: '亚洲',
      europe: '欧洲',
      americas: '美洲',
      oceania: '大洋洲',
      africa: '非洲',
    },
    citiesCount: count => `共 ${count} 个城市`,
    dayLabel: '白天',
    nightLabel: '夜晚',
    workingLabel: '工作时间 9:00–18:00',
    offWorkLabel: '非工作时间',
    dstBadge: '夏令时 DST',
    yesterdayBadge: '昨天',
    tomorrowBadge: '明天',
    removeCity: '移除城市',
    emptyCities: '当前列表为空，请上方添加城市或点击「常用 9 城」恢复默认列表。',
    meetingTitle: '跨时区会议最佳时段推荐',
    meetingSubtitle: '自动计算所选参会城市都在 9:00–18:00 工作时间内的交集时段',
    meetingParticipants: '选择参会城市（基于本地参考日）',
    meetingMinHint: '请至少选择 2 个城市进行跨时区会议时段匹配',
    meetingPerfectTitle: '找到全员工作时间交集（推荐会议时段）',
    meetingCompromiseTitle: '无全员 9:00–18:00 重叠，已推荐最不熬夜折中时段',
    meetingNoPerfectDesc: '所选城市时差过大，以下为夜间人数最少、工作时间覆盖最多的候选时段：',
    meetingTimelineTitle: '24 小时时段舒适度总览（按本地时间）',
    meetingTimelineHint: '绿色 = 全员 9:00–18:00 · 琥珀色 = 早晚可协调 · 灰色 = 含夜间成员（点击色块可预览该时刻）',
    meetingClickToPreview: '点击预览该时段',
    statusWorking: '工作时间',
    statusExtended: '早晚时段',
    statusNight: '夜间休息',
    converterTitle: '任一城市与本地时间互转',
    converterDesc: '输入某一城市的指定日期时间，即时换算为本地时间（或反向换算）',
    directionCityToLocal: '城市时间 → 本地时间',
    directionLocalToCity: '本地时间 → 城市时间',
    selectCityLabel: '目标城市',
    inputDateTimeLabel: '输入日期与时间',
    localTimezoneLabel: '本地时区',
    convertedResultLabel: '换算结果',
    dstGapWarning: '提示：该时刻恰好处于夏令时跳表空档，已自动顺延至有效时刻。',
    invalidInputWarning: '请输入有效的日期和时间。',
  },
  'en-US': {
    localClockBadge: 'Local Clock',
    liveBadge: 'Live',
    previewBadge: 'Time Preview',
    backToLive: 'Back to Live',
    format24h: '24-Hour',
    format12h: '12-Hour',
    sliderTitle: 'Time Slider · Scrub Any Moment Across Cities',
    sliderHint: 'Drag the slider or change the date to inspect all cities at that exact moment',
    dateLabel: 'Date',
    prevHour: '-1h',
    nextHour: '+1h',
    addCityBtn: 'Add City / Timezone',
    searchCityPh: 'Search city, country, or IANA zone (e.g. Tokyo, Europe/Zurich)...',
    builtinGroup: '24 Popular Cities',
    ianaGroup: 'All IANA Timezones',
    noMatch: 'No matching cities or timezones',
    alreadyAdded: 'Added',
    presetDefault: 'Default 9',
    presetAll24: 'All 24 Cities',
    regionAll: 'All',
    regions: {
      asia: 'Asia',
      europe: 'Europe',
      americas: 'Americas',
      oceania: 'Oceania',
      africa: 'Africa',
    },
    citiesCount: count => `${count} cities`,
    dayLabel: 'Daytime',
    nightLabel: 'Night',
    workingLabel: 'Working 9:00–18:00',
    offWorkLabel: 'Off Hours',
    dstBadge: 'DST',
    yesterdayBadge: 'Yesterday',
    tomorrowBadge: 'Tomorrow',
    removeCity: 'Remove city',
    emptyCities: 'No cities selected. Add a timezone above or click "Default 9" to restore.',
    meetingTitle: 'Best Cross-Timezone Meeting Windows',
    meetingSubtitle: 'Finds overlapping 9:00–18:00 working hours across selected participant cities',
    meetingParticipants: 'Participant Cities (Reference Date in Local Time)',
    meetingMinHint: 'Select at least 2 cities to compute cross-timezone meeting windows',
    meetingPerfectTitle: 'Full Working-Hour Overlap Found (Best Windows)',
    meetingCompromiseTitle: 'No Full 9:00–18:00 Overlap — Best Compromise Slots',
    meetingNoPerfectDesc: 'Time differences are wide; below are slots maximizing working hours and minimizing night hours:',
    meetingTimelineTitle: '24-Hour Comfort Timeline (Local Time)',
    meetingTimelineHint: 'Green = All in 9:00–18:00 · Amber = Extended hours · Gray = Includes night (click any block to preview)',
    meetingClickToPreview: 'Preview slot',
    statusWorking: 'Working',
    statusExtended: 'Extended',
    statusNight: 'Night',
    converterTitle: 'City ↔ Local Time Converter',
    converterDesc: 'Convert any specific date & time between a selected city and your local timezone',
    directionCityToLocal: 'City Time → Local Time',
    directionLocalToCity: 'Local Time → City Time',
    selectCityLabel: 'City',
    inputDateTimeLabel: 'Date & Time',
    localTimezoneLabel: 'Local Timezone',
    convertedResultLabel: 'Converted Result',
    dstGapWarning: 'Note: This wall time falls in a DST spring-forward gap and was adjusted automatically.',
    invalidInputWarning: 'Please enter a valid date and time.',
  },
  'ja-JP': {
    localClockBadge: '現地時計',
    liveBadge: 'リアルタイム',
    previewBadge: 'スライダープレビュー',
    backToLive: '現在時刻に戻す',
    format24h: '24時間表示',
    format12h: '12時間表示',
    sliderTitle: 'タイムスライダー · 任意の時刻の世界時計を確認',
    sliderHint: 'スライダーを動かすと、すべての都市カードがその時刻に同期します',
    dateLabel: '基準日',
    prevHour: '-1時間',
    nextHour: '+1時間',
    addCityBtn: '都市・タイムゾーンを追加',
    searchCityPh: '都市名、国名、または IANA タイムゾーンで検索...',
    builtinGroup: '主要 24 都市',
    ianaGroup: 'すべての IANA タイムゾーン',
    noMatch: '一致する都市またはタイムゾーンが見つかりません',
    alreadyAdded: '追加済み',
    presetDefault: '定番 9 都市',
    presetAll24: '全 24 都市',
    regionAll: 'すべて',
    regions: {
      asia: 'アジア',
      europe: 'ヨーロッパ',
      americas: 'アメリカ',
      oceania: 'オセアニア',
      africa: 'アフリカ',
    },
    citiesCount: count => `${count} 都市`,
    dayLabel: '昼間',
    nightLabel: '夜間',
    workingLabel: '営業時間 9:00–18:00',
    offWorkLabel: '営業時間外',
    dstBadge: '夏時間 DST',
    yesterdayBadge: '昨日',
    tomorrowBadge: '明日',
    removeCity: '都市を削除',
    emptyCities: '都市が選択されていません。上から追加するか「定番 9 都市」を押してください。',
    meetingTitle: 'タイムゾーン横断・最適会議時間帯レコメンド',
    meetingSubtitle: '選択した都市がすべて 9:00–18:00 の営業時間内に重なる時間帯を自動抽出',
    meetingParticipants: '参加都市を選択（現地時刻の基準日）',
    meetingMinHint: '2 都市以上を選択すると最適な会議時間帯を計算します',
    meetingPerfectTitle: '全都市が営業時間内で重複（おすすめ会議時間帯）',
    meetingCompromiseTitle: '全都市 9:00–18:00 の重複なし・最良の調整時間帯を表示',
    meetingNoPerfectDesc: '時差が大きいため、深夜帯が最も少ない候補時間帯を提案しています：',
    meetingTimelineTitle: '24時間快適度タイムライン（現地時間基準）',
    meetingTimelineHint: '緑 = 全員 9:00–18:00 · 橙 = 早朝/夕方 · 灰 = 深夜含む（クリックでプレビュー）',
    meetingClickToPreview: 'この時間帯をプレビュー',
    statusWorking: '営業時間',
    statusExtended: '早朝/夕方',
    statusNight: '深夜帯',
    converterTitle: '都市時刻 ↔ 現地時刻の相互変換',
    converterDesc: '任意の都市の日時を指定して現地時刻へ変換（またはその逆）',
    directionCityToLocal: '都市時刻 → 現地時刻',
    directionLocalToCity: '現地時刻 → 都市時刻',
    selectCityLabel: '対象都市',
    inputDateTimeLabel: '日時入力',
    localTimezoneLabel: '現地タイムゾーン',
    convertedResultLabel: '変換結果',
    dstGapWarning: '注意：この時刻はサマータイム切替の空白時間に該当するため自動調整されました。',
    invalidInputWarning: '有効な日時を入力してください。',
  },
}

const pad2 = (n: number) => String(n).padStart(2, '0')

function formatDisplayClock(
  snap: CityClockSnapshot,
  use12Hour: boolean,
  showSeconds: boolean
): { main: string; ampm?: string } {
  if (!use12Hour) {
    return { main: showSeconds ? snap.timeStr : snap.timeShort }
  }
  const period = snap.hour >= 12 ? 'PM' : 'AM'
  const hour12 = snap.hour % 12 === 0 ? 12 : snap.hour % 12
  const base = `${pad2(hour12)}:${pad2(snap.minute)}`
  return {
    main: showSeconds ? `${base}:${pad2(snap.second)}` : base,
    ampm: period,
  }
}

function formatSliderMinutes(minutes: number): string {
  const clamped = ((minutes % 1440) + 1440) % 1440
  const hh = Math.floor(clamped / 60)
  const mm = clamped % 60
  return `${pad2(hh)}:${pad2(mm)}`
}

export default function WorldClock() {
  const { language } = useI18n()
  const ui = UI_TEXT[language]

  const localTimeZone = useMemo(() => detectLocalTimeZone(), [])
  const allZones = useMemo(() => getAllAvailableTimeZones(), [])

  const [now, setNow] = useState<Date>(() => new Date())
  const [isLive, setIsLive] = useState(true)
  const [use12Hour, setUse12Hour] = useState(false)
  const [regionFilter, setRegionFilter] = useState<'all' | Exclude<CityRegion, 'other'>>('all')

  const [selectedZones, setSelectedZones] = useState<string[]>(DEFAULT_CITY_TIMEZONES)
  const [meetingZones, setMeetingZones] = useState<string[]>(() => {
    const base = [localTimeZone, 'Europe/London', 'America/New_York']
    return [...new Set(base)]
  })

  // Slider state (reference date in local timezone + minute of day 0..1425)
  const initialLocalParts = useMemo(() => getTimeZoneParts(new Date(), localTimeZone), [localTimeZone])
  const [sliderDateStr, setSliderDateStr] = useState(
    () => `${initialLocalParts.year}-${pad2(initialLocalParts.month)}-${pad2(initialLocalParts.day)}`
  )
  const [sliderMinutes, setSliderMinutes] = useState(
    () => initialLocalParts.hour * 60 + Math.floor(initialLocalParts.minute / 15) * 15
  )

  // Add city dropdown state
  const [pickerOpen, setPickerOpen] = useState(false)
  const [pickerQuery, setPickerQuery] = useState('')
  const pickerRef = useRef<HTMLDivElement>(null)
  const pickerInputRef = useRef<HTMLInputElement>(null)

  // Point-to-point converter state
  const [convDirection, setConvDirection] = useState<'cityToLocal' | 'localToCity'>('cityToLocal')
  const [convCityZone, setConvCityZone] = useState<string>('America/New_York')
  const [convDateTime, setConvDateTime] = useState<string>(() => {
    const p = getTimeZoneParts(new Date(), 'America/New_York')
    return `${p.year}-${pad2(p.month)}-${pad2(p.day)}T${pad2(p.hour)}:${pad2(p.minute)}`
  })

  // Live 1s ticker
  useEffect(() => {
    if (!isLive) return
    const timer = window.setInterval(() => {
      setNow(new Date())
    }, 1000)
    return () => window.clearInterval(timer)
  }, [isLive])

  // Close city picker on outside click
  useEffect(() => {
    if (!pickerOpen) return
    const onDocClick = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setPickerOpen(false)
      }
    }
    document.addEventListener('mousedown', onDocClick)
    return () => document.removeEventListener('mousedown', onDocClick)
  }, [pickerOpen])

  useEffect(() => {
    if (pickerOpen) {
      setTimeout(() => pickerInputRef.current?.focus(), 10)
    } else {
      setPickerQuery('')
    }
  }, [pickerOpen])

  // Effective reference Date (either live `now` or slider-selected moment)
  const activeDate = useMemo(() => {
    if (isLive) return now
    const match = sliderDateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/)
    if (!match) return now
    const year = Number(match[1])
    const month = Number(match[2])
    const day = Number(match[3])
    const hour = Math.floor(sliderMinutes / 60)
    const minute = sliderMinutes % 60
    const resolved = zonedWallTimeToDate({ year, month, day, hour, minute, second: 0 }, localTimeZone)
    return resolved.ok ? resolved.date : now
  }, [isLive, now, sliderDateStr, sliderMinutes, localTimeZone])

  // Keep slider synced while live
  const displayedSliderMinutes = useMemo(() => {
    if (!isLive) return sliderMinutes
    const p = getTimeZoneParts(now, localTimeZone)
    return p.hour * 60 + p.minute
  }, [isLive, now, sliderMinutes, localTimeZone])

  const displayedSliderDate = useMemo(() => {
    if (!isLive) return sliderDateStr
    const p = getTimeZoneParts(now, localTimeZone)
    return `${p.year}-${pad2(p.month)}-${pad2(p.day)}`
  }, [isLive, now, sliderDateStr, localTimeZone])

  const enterSliderMode = (nextMinutes: number, nextDateStr?: string) => {
    const currentParts = getTimeZoneParts(activeDate, localTimeZone)
    const baseDate = nextDateStr ?? `${currentParts.year}-${pad2(currentParts.month)}-${pad2(currentParts.day)}`

    let adjustedMinutes = nextMinutes
    let finalDate = baseDate
    if (adjustedMinutes < 0 || adjustedMinutes >= 1440) {
      const dayShift = Math.floor(adjustedMinutes / 1440)
      adjustedMinutes = ((adjustedMinutes % 1440) + 1440) % 1440
      const m = baseDate.match(/^(\d{4})-(\d{2})-(\d{2})$/)
      if (m) {
        const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + dayShift))
        finalDate = `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`
      }
    }

    setSliderDateStr(finalDate)
    setSliderMinutes(adjustedMinutes)
    setIsLive(false)
  }

  const handleBackToLive = () => {
    const fresh = new Date()
    setNow(fresh)
    setIsLive(true)
  }

  // Local clock snapshot
  const localSnapshot = useMemo(() => {
    const res = getCityClockSnapshot(activeDate, localTimeZone, localTimeZone, language)
    return res.ok ? res.data : null
  }, [activeDate, localTimeZone, language])

  // City snapshots
  const cityCards = useMemo(() => {
    return selectedZones
      .map(iana => {
        const meta = allZones.find(z => z.iana === iana)
        const snapRes = getCityClockSnapshot(activeDate, iana, localTimeZone, language)
        if (!snapRes.ok) return null
        return {
          iana,
          region: meta?.region ?? 'other',
          name: getCityDisplayName(iana, language),
          country: getCityCountryName(iana, language),
          snapshot: snapRes.data,
        }
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .filter(item => regionFilter === 'all' || item.region === regionFilter)
  }, [selectedZones, allZones, activeDate, localTimeZone, language, regionFilter])

  // Picker filtering
  const filteredPickerZones = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase()
    const matchCity = (c: WorldClockCity) => {
      if (!q) return true
      return (
        c.iana.toLowerCase().includes(q) ||
        c.names['zh-CN'].toLowerCase().includes(q) ||
        c.names['en-US'].toLowerCase().includes(q) ||
        c.names['ja-JP'].toLowerCase().includes(q) ||
        c.country['zh-CN'].toLowerCase().includes(q) ||
        c.country['en-US'].toLowerCase().includes(q) ||
        c.keywords.some(k => k.includes(q))
      )
    }
    const builtin = BUILTIN_WORLD_CLOCK_CITIES.filter(matchCity)
    const ianaExtras = allZones.filter(c => !c.isBuiltin && matchCity(c)).slice(0, q ? 60 : 30)
    return { builtin, ianaExtras }
  }, [pickerQuery, allZones])

  const handleAddZone = (iana: string) => {
    setSelectedZones(prev => (prev.includes(iana) ? prev : [...prev, iana]))
    setPickerOpen(false)
  }

  const handleRemoveZone = (iana: string) => {
    setSelectedZones(prev => prev.filter(z => z !== iana))
    setMeetingZones(prev => prev.filter(z => z !== iana))
  }

  const handleToggleMeetingZone = (iana: string) => {
    setMeetingZones(prev => (prev.includes(iana) ? prev.filter(z => z !== iana) : [...prev, iana]))
  }

  // Available candidate zones for meeting scheduler
  const availableMeetingCandidates = useMemo(() => {
    return [...new Set([localTimeZone, ...selectedZones])]
  }, [localTimeZone, selectedZones])

  // Meeting window calculation
  const meetingResult = useMemo(() => {
    if (meetingZones.length < 2) return null
    return findBestMeetingWindows(meetingZones, {
      baseDate: activeDate,
      referenceTimeZone: localTimeZone,
      workStartHour: 9,
      workEndHour: 18,
      stepMinutes: 30,
      durationMinutes: 60,
    })
  }, [meetingZones, activeDate, localTimeZone])

  // Point-to-point conversion
  const conversionResult = useMemo(() => {
    const match = convDateTime.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/)
    if (!match) return null
    const inputParts = {
      year: Number(match[1]),
      month: Number(match[2]),
      day: Number(match[3]),
      hour: Number(match[4]),
      minute: Number(match[5]),
      second: 0,
    }
    return convDirection === 'cityToLocal'
      ? convertCityTimeToLocal(inputParts, convCityZone, localTimeZone, language)
      : convertLocalTimeToCity(inputParts, convCityZone, localTimeZone, language)
  }, [convDateTime, convDirection, convCityZone, localTimeZone, language])

  const statusBadgeClass = (status: SlotWorkStatus) => {
    if (status === 'working') {
      return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60'
    }
    if (status === 'extended') {
      return 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800/60'
    }
    return 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400 border-gray-200 dark:border-gray-700'
  }

  const statusLabel = (status: SlotWorkStatus) => {
    if (status === 'working') return ui.statusWorking
    if (status === 'extended') return ui.statusExtended
    return ui.statusNight
  }

  const localDisplay = localSnapshot ? formatDisplayClock(localSnapshot, use12Hour, isLive) : null

  return (
    <ToolPage>
      <div className="flex flex-col gap-6">
        {/* Top Local Clock + Time Slider Card */}
        <section className="card p-5 sm:p-6 bg-gradient-to-br from-white to-gray-50/80 dark:from-gray-900 dark:to-gray-950/80">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 pb-5 border-b border-gray-200 dark:border-gray-800">
            <div className="flex items-start gap-4">
              <div
                className={`p-3 rounded-2xl shrink-0 ${
                  localSnapshot?.isDay
                    ? 'bg-amber-100 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400'
                    : 'bg-indigo-100 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-400'
                }`}
              >
                {localSnapshot?.isDay ? <Sun className="w-7 h-7" /> : <Moon className="w-7 h-7" />}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="badge bg-brand-100 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300">
                    {ui.localClockBadge}
                  </span>
                  <span
                    className={`badge inline-flex items-center gap-1 ${
                      isLive
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                    }`}
                  >
                    <Radio className={`w-3 h-3 ${isLive ? 'animate-pulse' : ''}`} />
                    {isLive ? ui.liveBadge : ui.previewBadge}
                  </span>
                  {localSnapshot?.isDst && (
                    <span className="badge bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
                      {ui.dstBadge}
                    </span>
                  )}
                </div>

                <div className="flex items-baseline gap-2 flex-wrap">
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                    {getCityDisplayName(localTimeZone, language)}
                  </h2>
                  <span className="text-xs font-mono text-gray-500 dark:text-gray-400">
                    {localTimeZone} · {localSnapshot?.offsetLabel}
                  </span>
                </div>

                {localSnapshot && (
                  <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                    {localSnapshot.dateStr} · {localSnapshot.weekday} ·{' '}
                    <span
                      className={
                        localSnapshot.isWorking
                          ? 'text-emerald-600 dark:text-emerald-400 font-medium'
                          : 'text-gray-500 dark:text-gray-400'
                      }
                    >
                      {localSnapshot.isWorking ? ui.workingLabel : ui.offWorkLabel}
                    </span>
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between lg:justify-end gap-4">
              {localDisplay && (
                <div className="flex items-baseline gap-1.5">
                  <span className="text-4xl sm:text-5xl font-bold font-mono tracking-tight tabular-nums text-gray-900 dark:text-gray-100">
                    {localDisplay.main}
                  </span>
                  {localDisplay.ampm && (
                    <span className="text-sm font-semibold font-mono text-brand-600 dark:text-brand-400">
                      {localDisplay.ampm}
                    </span>
                  )}
                </div>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setUse12Hour(v => !v)}
                  className="btn-secondary btn-sm"
                >
                  <Clock className="w-3.5 h-3.5" />
                  {use12Hour ? ui.format12h : ui.format24h}
                </button>
                {localSnapshot && (
                  <CopyButton
                    text={`${getCityDisplayName(localTimeZone, language)} (${localTimeZone}): ${localSnapshot.dateStr} ${localSnapshot.timeStr} (${localSnapshot.offsetLabel})`}
                  />
                )}
                {!isLive && (
                  <button
                    type="button"
                    onClick={handleBackToLive}
                    className="btn-primary btn-sm"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {ui.backToLive}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Interactive Time Slider */}
          <div className="pt-5 flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="text-sm font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-brand-500" />
                  <span>{ui.sliderTitle}</span>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{ui.sliderHint}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-400">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{ui.dateLabel}</span>
                  <input
                    type="date"
                    value={displayedSliderDate}
                    onChange={e => {
                      if (e.target.value) {
                        enterSliderMode(displayedSliderMinutes, e.target.value)
                      }
                    }}
                    className="px-2 py-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-xs font-mono text-gray-800 dark:text-gray-200"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => enterSliderMode(displayedSliderMinutes - 60, displayedSliderDate)}
                  className="btn-secondary btn-sm font-mono"
                >
                  {ui.prevHour}
                </button>
                <button
                  type="button"
                  onClick={() => enterSliderMode(displayedSliderMinutes + 60, displayedSliderDate)}
                  className="btn-secondary btn-sm font-mono"
                >
                  {ui.nextHour}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs font-mono text-gray-500 dark:text-gray-400 w-10 shrink-0">00:00</span>
              <input
                type="range"
                min={0}
                max={1425}
                step={15}
                value={Math.min(1425, Math.floor(displayedSliderMinutes / 15) * 15)}
                onChange={e => enterSliderMode(Number(e.target.value), displayedSliderDate)}
                aria-label={ui.sliderTitle}
                className="w-full h-2 rounded-lg appearance-none cursor-pointer accent-brand-600 bg-gray-200 dark:bg-gray-800"
              />
              <span className="text-xs font-mono font-semibold text-brand-600 dark:text-brand-400 w-12 text-right shrink-0">
                {formatSliderMinutes(displayedSliderMinutes)}
              </span>
            </div>
          </div>
        </section>

        {/* Toolbar: Add City + Presets + Region Filter */}
        <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {/* Searchable Add City Dropdown */}
            <div ref={pickerRef} className="relative">
              <button
                type="button"
                onClick={() => setPickerOpen(v => !v)}
                aria-expanded={pickerOpen}
                className="btn-primary btn-sm"
              >
                <Plus className="w-4 h-4" />
                <span>{ui.addCityBtn}</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${pickerOpen ? 'rotate-180' : ''}`} />
              </button>

              {pickerOpen && (
                <div className="absolute left-0 z-30 mt-2 w-80 sm:w-96 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-xl overflow-hidden">
                  <div className="p-2.5 border-b border-gray-100 dark:border-gray-800 flex items-center gap-2">
                    <Search className="w-4 h-4 text-gray-400 shrink-0" />
                    <input
                      ref={pickerInputRef}
                      type="text"
                      value={pickerQuery}
                      onChange={e => setPickerQuery(e.target.value)}
                      placeholder={ui.searchCityPh}
                      className="w-full bg-transparent text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none"
                    />
                  </div>
                  <div className="max-h-72 overflow-y-auto py-1">
                    {filteredPickerZones.builtin.length > 0 && (
                      <>
                        <div className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                          {ui.builtinGroup}
                        </div>
                        {filteredPickerZones.builtin.map(city => {
                          const added = selectedZones.includes(city.iana)
                          return (
                            <button
                              key={city.iana}
                              type="button"
                              disabled={added}
                              onClick={() => handleAddZone(city.iana)}
                              className="w-full px-3 py-2 text-left text-sm flex items-center justify-between gap-2 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <div className="min-w-0">
                                <span className="font-medium text-gray-900 dark:text-gray-100">
                                  {city.names[language]}
                                </span>
                                <span className="ml-1.5 text-xs text-gray-500 dark:text-gray-400">
                                  {city.country[language]} · {city.iana}
                                </span>
                              </div>
                              {added && (
                                <span className="text-[11px] text-brand-600 dark:text-brand-400 shrink-0">
                                  {ui.alreadyAdded}
                                </span>
                              )}
                            </button>
                          )
                        })}
                      </>
                    )}

                    {filteredPickerZones.ianaExtras.length > 0 && (
                      <>
                        <div className="px-3 py-1 mt-1 text-[11px] font-semibold uppercase tracking-wider text-gray-400 border-t border-gray-100 dark:border-gray-800">
                          {ui.ianaGroup}
                        </div>
                        {filteredPickerZones.ianaExtras.map(city => {
                          const added = selectedZones.includes(city.iana)
                          return (
                            <button
                              key={city.iana}
                              type="button"
                              disabled={added}
                              onClick={() => handleAddZone(city.iana)}
                              className="w-full px-3 py-2 text-left text-sm flex items-center justify-between gap-2 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <span className="font-mono text-xs text-gray-700 dark:text-gray-300 truncate">
                                {city.iana}
                              </span>
                              {added && (
                                <span className="text-[11px] text-brand-600 dark:text-brand-400 shrink-0">
                                  {ui.alreadyAdded}
                                </span>
                              )}
                            </button>
                          )
                        })}
                      </>
                    )}

                    {filteredPickerZones.builtin.length === 0 && filteredPickerZones.ianaExtras.length === 0 && (
                      <div className="px-3 py-6 text-center text-xs text-gray-400">{ui.noMatch}</div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setSelectedZones(DEFAULT_CITY_TIMEZONES)
                setRegionFilter('all')
              }}
              className="btn-secondary btn-sm"
            >
              {ui.presetDefault}
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedZones(BUILTIN_WORLD_CLOCK_CITIES.map(c => c.iana))
                setRegionFilter('all')
              }}
              className="btn-secondary btn-sm"
            >
              <Globe className="w-3.5 h-3.5" />
              {ui.presetAll24}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'asia', 'europe', 'americas', 'oceania', 'africa'] as const).map(region => (
              <button
                key={region}
                type="button"
                onClick={() => setRegionFilter(region)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                  regionFilter === region
                    ? 'bg-brand-600 text-white'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                }`}
              >
                {region === 'all' ? ui.regionAll : ui.regions[region]}
              </button>
            ))}
            <span className="text-xs text-gray-400 ml-1">{ui.citiesCount(cityCards.length)}</span>
          </div>
        </section>

        {/* City Cards Grid */}
        {cityCards.length === 0 ? (
          <div className="card p-8 text-center text-sm text-gray-500 dark:text-gray-400">
            {ui.emptyCities}
          </div>
        ) : (
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {cityCards.map(({ iana, name, country, snapshot }) => {
              const clockDisplay = formatDisplayClock(snapshot, use12Hour, isLive)
              const isSameAsLocal = iana === localTimeZone
              return (
                <article
                  key={iana}
                  className={`card p-4 flex flex-col justify-between gap-3 transition-all hover:shadow-md ${
                    snapshot.isDay
                      ? 'border-amber-200/70 dark:border-amber-900/40'
                      : 'border-indigo-200/70 dark:border-indigo-900/40 bg-slate-50/40 dark:bg-slate-900/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="font-semibold text-base text-gray-900 dark:text-gray-100 truncate">
                          {name}
                        </h3>
                        <span className="text-xs text-gray-400 dark:text-gray-500">{country}</span>
                        {isSameAsLocal && (
                          <span className="badge bg-brand-100 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300 text-[10px]">
                            {ui.localClockBadge}
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-mono text-gray-500 dark:text-gray-400 mt-0.5 truncate">
                        {iana} · {snapshot.offsetLabel}
                        {snapshot.tzAbbr ? ` (${snapshot.tzAbbr})` : ''}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <span
                        title={snapshot.isDay ? ui.dayLabel : ui.nightLabel}
                        className={`p-1.5 rounded-lg ${
                          snapshot.isDay
                            ? 'bg-amber-100 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400'
                            : 'bg-indigo-100 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-300'
                        }`}
                      >
                        {snapshot.isDay ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                      </span>
                      <CopyButton
                        text={`${name} (${iana}): ${snapshot.dateStr} ${isLive ? snapshot.timeStr : snapshot.timeShort} (${snapshot.offsetLabel})`}
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveZone(iana)}
                        title={ui.removeCity}
                        aria-label={ui.removeCity}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-3xl font-bold font-mono tracking-tight tabular-nums text-gray-900 dark:text-gray-100">
                        {clockDisplay.main}
                      </span>
                      {clockDisplay.ampm && (
                        <span className="text-xs font-semibold font-mono text-brand-600 dark:text-brand-400">
                          {clockDisplay.ampm}
                        </span>
                      )}
                    </div>

                    <div className="text-right">
                      <div className="text-xs font-medium text-gray-700 dark:text-gray-300">
                        {snapshot.dateStr} · {snapshot.weekday}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        {snapshot.diffLabel}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-gray-100 dark:border-gray-800/80">
                    <span
                      className={`badge inline-flex items-center gap-1 ${
                        snapshot.isWorking
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                      }`}
                    >
                      <Briefcase className="w-3 h-3" />
                      {snapshot.isWorking ? ui.workingLabel : ui.offWorkLabel}
                    </span>

                    {snapshot.dayDiff !== 0 && (
                      <span className="badge bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300">
                        {snapshot.dayDiff < 0 ? ui.yesterdayBadge : ui.tomorrowBadge}
                      </span>
                    )}

                    {snapshot.isDst && (
                      <span className="badge bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
                        {ui.dstBadge}
                      </span>
                    )}
                  </div>
                </article>
              )
            })}
          </section>
        )}

        {/* Cross-Timezone Meeting Scheduler Card */}
        <section className="card p-5 sm:p-6 flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                <Users className="w-5 h-5 text-brand-500" />
                <span>{ui.meetingTitle}</span>
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{ui.meetingSubtitle}</p>
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-2">
              {ui.meetingParticipants}
            </div>
            <div className="flex flex-wrap gap-2">
              {availableMeetingCandidates.map(iana => {
                const active = meetingZones.includes(iana)
                return (
                  <button
                    key={iana}
                    type="button"
                    onClick={() => handleToggleMeetingZone(iana)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                      active
                        ? 'bg-brand-600 text-white border-brand-600'
                        : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-brand-400'
                    }`}
                  >
                    {getCityDisplayName(iana, language)}
                  </button>
                )
              })}
            </div>
          </div>

          {!meetingResult || !meetingResult.ok ? (
            <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-800/60 text-sm text-gray-500 dark:text-gray-400">
              {ui.meetingMinHint}
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <div
                className={`p-4 rounded-xl border ${
                  meetingResult.hasPerfectOverlap
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60'
                    : 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/60'
                }`}
              >
                <div className="font-semibold text-sm text-gray-900 dark:text-gray-100">
                  {meetingResult.hasPerfectOverlap ? ui.meetingPerfectTitle : ui.meetingCompromiseTitle}
                </div>
                {!meetingResult.hasPerfectOverlap && (
                  <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">{ui.meetingNoPerfectDesc}</p>
                )}

                <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3">
                  {meetingResult.recommendedWindows.map((win, idx) => (
                    <div
                      key={`${win.startUtcMs}-${idx}`}
                      className="p-3 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 flex flex-col gap-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-semibold text-sm text-gray-900 dark:text-gray-100">
                          {win.referenceDateStr} · {win.referenceStartTime} – {win.referenceEndTime}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const p = getTimeZoneParts(new Date(win.startUtcMs), localTimeZone)
                            enterSliderMode(p.hour * 60 + p.minute, `${p.year}-${pad2(p.month)}-${pad2(p.day)}`)
                          }}
                          className="text-xs font-medium text-brand-600 dark:text-brand-400 hover:underline"
                        >
                          {ui.meetingClickToPreview}
                        </button>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        {win.participants.map(part => (
                          <div key={part.timeZone} className="flex items-center justify-between gap-2 text-xs">
                            <span className="text-gray-700 dark:text-gray-300 truncate">
                              {getCityDisplayName(part.timeZone, language)}
                            </span>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-mono text-gray-900 dark:text-gray-100">
                                {part.startTime}–{part.endTime}
                              </span>
                              <span className={`px-2 py-0.5 rounded-full border text-[10px] font-medium ${statusBadgeClass(part.status)}`}>
                                {statusLabel(part.status)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 24h Interactive Comfort Timeline */}
              <div>
                <div className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                  {ui.meetingTimelineTitle}
                </div>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5 mb-2">
                  {ui.meetingTimelineHint}
                </p>
                <div className="grid grid-cols-6 sm:grid-cols-12 lg:grid-cols-[repeat(24,minmax(0,1fr))] gap-1">
                  {meetingResult.slots
                    .filter((_, idx) => idx % 2 === 0)
                    .map(slot => {
                      const bg = slot.allWorking
                        ? 'bg-emerald-500 hover:bg-emerald-600 text-white'
                        : slot.nightCount === 0
                          ? 'bg-amber-400 hover:bg-amber-500 text-gray-900'
                          : 'bg-gray-200 dark:bg-gray-800 hover:bg-gray-300 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400'
                      return (
                        <button
                          key={slot.startUtcMs}
                          type="button"
                          title={`${slot.referenceStartTime} (${slot.workingCount}/${slot.participants.length} ${ui.statusWorking})`}
                          onClick={() => {
                            const p = getTimeZoneParts(new Date(slot.startUtcMs), localTimeZone)
                            enterSliderMode(p.hour * 60 + p.minute, `${p.year}-${pad2(p.month)}-${pad2(p.day)}`)
                          }}
                          className={`py-1.5 rounded text-[10px] font-mono font-medium transition-colors ${bg}`}
                        >
                          {pad2(slot.referenceHour)}
                        </button>
                      )
                    })}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* City <-> Local Time Point Converter Card */}
        <section className="card p-5 sm:p-6 flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                <ArrowLeftRight className="w-5 h-5 text-brand-500" />
                <span>{ui.converterTitle}</span>
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{ui.converterDesc}</p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setConvDirection('cityToLocal')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  convDirection === 'cityToLocal'
                    ? 'bg-brand-600 text-white'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
                }`}
              >
                {ui.directionCityToLocal}
              </button>
              <button
                type="button"
                onClick={() => setConvDirection('localToCity')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  convDirection === 'localToCity'
                    ? 'bg-brand-600 text-white'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400'
                }`}
              >
                {ui.directionLocalToCity}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div>
              <label className="label text-xs">{ui.selectCityLabel}</label>
              <select
                value={convCityZone}
                onChange={e => setConvCityZone(e.target.value)}
                className="select-field w-full"
              >
                {BUILTIN_WORLD_CLOCK_CITIES.map(c => (
                  <option key={c.iana} value={c.iana}>
                    {c.names[language]} ({c.iana})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label text-xs">
                {ui.inputDateTimeLabel} (
                {convDirection === 'cityToLocal'
                  ? getCityDisplayName(convCityZone, language)
                  : getCityDisplayName(localTimeZone, language)}
                )
              </label>
              <input
                type="datetime-local"
                value={convDateTime}
                onChange={e => setConvDateTime(e.target.value)}
                className="input-field font-mono"
              />
            </div>

            <div className="p-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60">
              <div className="text-[11px] text-gray-500 dark:text-gray-400">
                {ui.convertedResultLabel} (
                {convDirection === 'cityToLocal'
                  ? `${ui.localTimezoneLabel}: ${getCityDisplayName(localTimeZone, language)}`
                  : getCityDisplayName(convCityZone, language)}
                )
              </div>
              {conversionResult && conversionResult.ok ? (
                <div className="flex items-center justify-between gap-2 mt-1">
                  <div>
                    <div className="font-mono font-bold text-base text-gray-900 dark:text-gray-100">
                      {conversionResult.to.dateStr} {conversionResult.to.timeShort}
                    </div>
                    <div className="text-[11px] text-gray-500 dark:text-gray-400">
                      {conversionResult.to.weekday} · {conversionResult.to.offsetLabel}
                      {conversionResult.to.isDst ? ` · ${ui.dstBadge}` : ''}
                    </div>
                  </div>
                  <CopyButton
                    text={`${conversionResult.to.dateStr} ${conversionResult.to.timeShort} (${conversionResult.to.offsetLabel})`}
                  />
                </div>
              ) : (
                <div className="text-xs text-red-500 mt-1">{ui.invalidInputWarning}</div>
              )}
            </div>
          </div>

          {conversionResult && conversionResult.ok && conversionResult.isDstGap && (
            <div className="text-xs text-amber-600 dark:text-amber-400">{ui.dstGapWarning}</div>
          )}
        </section>
      </div>
    </ToolPage>
  )
}
