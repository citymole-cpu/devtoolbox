import { useState, useEffect, useRef, useCallback } from 'react';
import ToolPage from '../../components/ToolPage';
import { useI18n } from '../../components/I18nProvider';
import type { Language } from '../../lib/i18n';
import {
  DEFAULT_POMODORO_SETTINGS,
  MIN_DURATION_MINUTES,
  MAX_DURATION_MINUTES,
  MIN_LONG_BREAK_INTERVAL,
  MAX_LONG_BREAK_INTERVAL,
  type PomodoroPhase,
  type PomodoroSettings,
  type DailyPomodoroStats,
  getPhaseDurationSeconds,
  formatPomodoroTime,
  computeProgressRatio,
  getNextPhaseTransition,
  parseDurationInput,
  parseIntervalInput,
  loadDailyStats,
  saveDailyStats,
  recordCompletedPomodoro,
  loadPomodoroSettings,
  savePomodoroSettings,
  formatPomodoroDocumentTitle,
  getLocalDateKey,
} from '../../lib/pomodoro';
import {
  Play,
  Pause,
  RotateCcw,
  SkipForward,
  Volume2,
  VolumeX,
  BellRing,
  Flame,
  Coffee,
  Sparkles,
  CheckCircle2,
  SlidersHorizontal,
  AlertCircle,
  X,
  Trash2,
} from 'lucide-react';

interface PomodoroLocale {
  work: string;
  shortBreak: string;
  longBreak: string;
  start: string;
  pause: string;
  resume: string;
  reset: string;
  skip: string;
  soundOn: string;
  soundOff: string;
  testSound: string;
  autoStartNext: string;
  cycleProgress: string;
  roundLabel: string;
  bannerStartWork: string;
  bannerStartWorkSub: string;
  bannerStartShortBreak: string;
  bannerStartShortBreakSub: string;
  bannerStartLongBreak: string;
  bannerStartLongBreakSub: string;
  dismiss: string;
  todayStatsTitle: string;
  completedToday: string;
  focusMinutesToday: string;
  minutesUnit: string;
  pomodoroUnit: string;
  resetStats: string;
  settingsTitle: string;
  workMinutesLabel: string;
  shortBreakMinutesLabel: string;
  longBreakMinutesLabel: string;
  longBreakIntervalLabel: string;
  minutesRangeHint: string;
  intervalRangeHint: string;
  presetsTitle: string;
  presetClassic: string;
  presetDeep: string;
  presetSprint: string;
  resetDefaults: string;
  errDurationRange: string;
  errIntervalRange: string;
  settingsLockedHint: string;
  phaseWorkDesc: string;
  phaseShortBreakDesc: string;
  phaseLongBreakDesc: string;
  elapsedLabel: string;
}

const LOCALES: Record<Language, PomodoroLocale> = {
  'zh-CN': {
    work: '专注工作',
    shortBreak: '短休息',
    longBreak: '长休息',
    start: '开始专注',
    pause: '暂停',
    resume: '继续',
    reset: '重置',
    skip: '跳过当前阶段',
    soundOn: '提示音已开',
    soundOff: '已静音',
    testSound: '试听',
    autoStartNext: '阶段切换后自动开始下一轮',
    cycleProgress: '当前循环进度',
    roundLabel: '第 {current} / {total} 个番茄',
    bannerStartWork: '开始工作！',
    bannerStartWorkSub: '休息结束，重新进入专注状态',
    bannerStartShortBreak: '开始休息！',
    bannerStartShortBreakSub: '完成 1 个番茄，短暂放松一下吧',
    bannerStartLongBreak: '开始长休息！',
    bannerStartLongBreakSub: '已完成一整轮番茄循环，好好休息充充电',
    dismiss: '知道了',
    todayStatsTitle: '今日专注统计',
    completedToday: '今日完成番茄',
    focusMinutesToday: '累计专注时长',
    minutesUnit: '分钟',
    pomodoroUnit: '个',
    resetStats: '清空今日记录',
    settingsTitle: '计时与循环设置',
    workMinutesLabel: '工作时长（分钟）',
    shortBreakMinutesLabel: '短休息（分钟）',
    longBreakMinutesLabel: '长休息（分钟）',
    longBreakIntervalLabel: '长休息间隔（番茄数）',
    minutesRangeHint: '范围：1–120 分钟',
    intervalRangeHint: '每完成 N 个番茄进入长休息（1–12）',
    presetsTitle: '快捷方案',
    presetClassic: '经典 25/5/15',
    presetDeep: '深度 50/10/20',
    presetSprint: '冲刺 15/3/10',
    resetDefaults: '恢复默认',
    errDurationRange: '请输入 1 到 120 之间的整数分钟数',
    errIntervalRange: '循环次数请输入 1 到 12 之间的整数',
    settingsLockedHint: '计时运行中修改参数将在下一阶段或重置后生效',
    phaseWorkDesc: '保持专注，远离干扰',
    phaseShortBreakDesc: '起身活动、远眺放松',
    phaseLongBreakDesc: '完成完整循环，充分恢复精力',
    elapsedLabel: '已完成',
  },
  'en-US': {
    work: 'Focus',
    shortBreak: 'Short Break',
    longBreak: 'Long Break',
    start: 'Start',
    pause: 'Pause',
    resume: 'Resume',
    reset: 'Reset',
    skip: 'Skip Phase',
    soundOn: 'Sound On',
    soundOff: 'Muted',
    testSound: 'Test',
    autoStartNext: 'Auto-start next phase on switch',
    cycleProgress: 'Cycle Progress',
    roundLabel: 'Pomodoro {current} / {total}',
    bannerStartWork: 'Start Working!',
    bannerStartWorkSub: 'Break is over — time to focus again.',
    bannerStartShortBreak: 'Take a Break!',
    bannerStartShortBreakSub: 'Pomodoro complete — enjoy a short rest.',
    bannerStartLongBreak: 'Time for a Long Break!',
    bannerStartLongBreakSub: 'Full cycle complete — recharge your energy.',
    dismiss: 'Dismiss',
    todayStatsTitle: "Today's Focus Stats",
    completedToday: 'Completed Today',
    focusMinutesToday: 'Total Focus Time',
    minutesUnit: 'min',
    pomodoroUnit: '',
    resetStats: 'Clear Today',
    settingsTitle: 'Timer & Cycle Settings',
    workMinutesLabel: 'Work Duration (min)',
    shortBreakMinutesLabel: 'Short Break (min)',
    longBreakMinutesLabel: 'Long Break (min)',
    longBreakIntervalLabel: 'Long Break After (cycles)',
    minutesRangeHint: 'Range: 1–120 min',
    intervalRangeHint: 'Long break every N pomodoros (1–12)',
    presetsTitle: 'Quick Presets',
    presetClassic: 'Classic 25/5/15',
    presetDeep: 'Deep 50/10/20',
    presetSprint: 'Sprint 15/3/10',
    resetDefaults: 'Defaults',
    errDurationRange: 'Please enter a whole number between 1 and 120 minutes.',
    errIntervalRange: 'Please enter a whole number between 1 and 12 cycles.',
    settingsLockedHint: 'Changes made while running apply on next phase or reset.',
    phaseWorkDesc: 'Stay focused and avoid distractions',
    phaseShortBreakDesc: 'Stretch your legs and rest your eyes',
    phaseLongBreakDesc: 'Great job! Take a longer restorative break',
    elapsedLabel: 'Progress',
  },
  'ja-JP': {
    work: '集中作業',
    shortBreak: '小休憩',
    longBreak: '長い休憩',
    start: '開始',
    pause: '一時停止',
    resume: '再開',
    reset: 'リセット',
    skip: '次のフェーズへ',
    soundOn: '通知音オン',
    soundOff: 'ミュート',
    testSound: '試聴',
    autoStartNext: '切替後に次のフェーズを自動開始',
    cycleProgress: 'サイクル進捗',
    roundLabel: 'ポモドーロ {current} / {total}',
    bannerStartWork: '作業を始めましょう！',
    bannerStartWorkSub: '休憩終了です。再び集中モードへ',
    bannerStartShortBreak: '休憩しましょう！',
    bannerStartShortBreakSub: '1ポモドーロ完了。少しリラックスしてください',
    bannerStartLongBreak: '長い休憩を取りましょう！',
    bannerStartLongBreakSub: '1サイクル達成です。しっかりリフレッシュしましょう',
    dismiss: '閉じる',
    todayStatsTitle: '本日の集中記録',
    completedToday: '本日完了したポモドーロ',
    focusMinutesToday: '累計集中時間',
    minutesUnit: '分',
    pomodoroUnit: '回',
    resetStats: '本日分をクリア',
    settingsTitle: 'タイマー・サイクル設定',
    workMinutesLabel: '作業時間（分）',
    shortBreakMinutesLabel: '小休憩（分）',
    longBreakMinutesLabel: '長い休憩（分）',
    longBreakIntervalLabel: '長い休憩の間隔（回数）',
    minutesRangeHint: '範囲：1〜120 分',
    intervalRangeHint: 'N 回完了ごとに長い休憩（1〜12）',
    presetsTitle: 'プリセット',
    presetClassic: '標準 25/5/15',
    presetDeep: '集中 50/10/20',
    presetSprint: '短期 15/3/10',
    resetDefaults: '初期値に戻す',
    errDurationRange: '1〜120 の整数（分）を入力してください',
    errIntervalRange: '1〜12 の整数（回数）を入力してください',
    settingsLockedHint: '計測中の変更は次のフェーズまたはリセット後に反映されます',
    phaseWorkDesc: '集中を保ち、タスクに取り組みましょう',
    phaseShortBreakDesc: '席を立って軽くストレッチしましょう',
    phaseLongBreakDesc: 'お疲れさまでした！しっかり休みましょう',
    elapsedLabel: '進捗',
  },
};

const PHASE_STYLES: Record<
  PomodoroPhase,
  {
    ringStroke: string;
    badgeBg: string;
    primaryBtn: string;
    tabActive: string;
    bannerBg: string;
    dotActive: string;
  }
> = {
  work: {
    ringStroke: 'stroke-rose-500 dark:stroke-rose-400',
    badgeBg: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/70',
    primaryBtn: 'bg-rose-600 hover:bg-rose-700 text-white',
    tabActive: 'bg-rose-600 text-white shadow-sm',
    bannerBg: 'bg-rose-50 border-rose-300 text-rose-900 dark:bg-rose-950/60 dark:border-rose-700 dark:text-rose-100',
    dotActive: 'bg-rose-500 border-rose-500',
  },
  shortBreak: {
    ringStroke: 'stroke-emerald-500 dark:stroke-emerald-400',
    badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70',
    primaryBtn: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    tabActive: 'bg-emerald-600 text-white shadow-sm',
    bannerBg: 'bg-emerald-50 border-emerald-300 text-emerald-900 dark:bg-emerald-950/60 dark:border-emerald-700 dark:text-emerald-100',
    dotActive: 'bg-emerald-500 border-emerald-500',
  },
  longBreak: {
    ringStroke: 'stroke-blue-500 dark:stroke-blue-400',
    badgeBg: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800/70',
    primaryBtn: 'bg-blue-600 hover:bg-blue-700 text-white',
    tabActive: 'bg-blue-600 text-white shadow-sm',
    bannerBg: 'bg-blue-50 border-blue-300 text-blue-900 dark:bg-blue-950/60 dark:border-blue-700 dark:text-blue-100',
    dotActive: 'bg-blue-500 border-blue-500',
  },
};

function getSafeStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export default function PomodoroTimer() {
  const { language } = useI18n();
  const txt = LOCALES[language] || LOCALES['zh-CN'];

  const [settings, setSettings] = useState<PomodoroSettings>(() =>
    loadPomodoroSettings(getSafeStorage())
  );
  const [workInput, setWorkInput] = useState<string>(() => String(settings.workMinutes));
  const [shortBreakInput, setShortBreakInput] = useState<string>(() => String(settings.shortBreakMinutes));
  const [longBreakInput, setLongBreakInput] = useState<string>(() => String(settings.longBreakMinutes));
  const [intervalInput, setIntervalInput] = useState<string>(() => String(settings.longBreakInterval));

  const [phase, setPhase] = useState<PomodoroPhase>('work');
  const [totalSeconds, setTotalSeconds] = useState<number>(() =>
    getPhaseDurationSeconds('work', settings)
  );
  const [remainingSeconds, setRemainingSeconds] = useState<number>(() =>
    getPhaseDurationSeconds('work', settings)
  );
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [sessionId, setSessionId] = useState<number>(0);
  const [completedWorkInCycle, setCompletedWorkInCycle] = useState<number>(0);

  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [autoStartNext, setAutoStartNext] = useState<boolean>(true);
  const [bannerPhase, setBannerPhase] = useState<PomodoroPhase | null>(null);

  const [dailyStats, setDailyStats] = useState<DailyPomodoroStats>(() =>
    loadDailyStats(getSafeStorage())
  );

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const endTimeRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const originalTitleRef = useRef<string | null>(null);

  // Refs to read fresh values inside completion callback without restarting interval
  const phaseRef = useRef<PomodoroPhase>(phase);
  const completedInCycleRef = useRef<number>(completedWorkInCycle);
  const settingsRef = useRef<PomodoroSettings>(settings);
  const autoStartNextRef = useRef<boolean>(autoStartNext);
  const soundEnabledRef = useRef<boolean>(soundEnabled);

  phaseRef.current = phase;
  completedInCycleRef.current = completedWorkInCycle;
  settingsRef.current = settings;
  autoStartNextRef.current = autoStartNext;
  soundEnabledRef.current = soundEnabled;

  // Persist settings whenever valid settings update
  useEffect(() => {
    savePomodoroSettings(getSafeStorage(), settings);
  }, [settings]);

  // Check date rollover periodically (in case tab stays open past midnight)
  useEffect(() => {
    const syncDateStats = () => {
      const today = getLocalDateKey();
      setDailyStats((prev) => (prev.date === today ? prev : loadDailyStats(getSafeStorage())));
    };
    const id = setInterval(syncDateStats, 60_000);
    return () => clearInterval(id);
  }, []);

  const ensureAudioContext = useCallback((): AudioContext | null => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }
      return audioCtxRef.current;
    } catch {
      return null;
    }
  }, []);

  const playPhaseChime = useCallback(
    (targetPhase: PomodoroPhase, force = false) => {
      if (!force && !soundEnabledRef.current) return;
      try {
        const ctx = ensureAudioContext();
        if (!ctx) return;
        const now = ctx.currentTime;
        // Distinct pleasant melodies: ascending chime for break, crisp double-chime for work
        const notes =
          targetPhase === 'work'
            ? [
                { freq: 659.25, offset: 0, dur: 0.18 },
                { freq: 880, offset: 0.22, dur: 0.28 },
              ]
            : targetPhase === 'longBreak'
              ? [
                  { freq: 523.25, offset: 0, dur: 0.18 },
                  { freq: 659.25, offset: 0.2, dur: 0.18 },
                  { freq: 783.99, offset: 0.4, dur: 0.22 },
                  { freq: 1046.5, offset: 0.64, dur: 0.36 },
                ]
              : [
                  { freq: 587.33, offset: 0, dur: 0.18 },
                  { freq: 783.99, offset: 0.22, dur: 0.2 },
                  { freq: 987.77, offset: 0.46, dur: 0.3 },
                ];

        notes.forEach(({ freq, offset, dur }) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + offset);
          gain.gain.setValueAtTime(0.001, now + offset);
          gain.gain.exponentialRampToValueAtTime(0.24, now + offset + 0.025);
          gain.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + offset);
          osc.stop(now + offset + dur + 0.02);
        });
      } catch {
        // Ignore audio errors in restricted environments
      }
    },
    [ensureAudioContext]
  );

  const performPhaseTransition = useCallback(
    (countCompletion: boolean, allowAutoStart: boolean) => {
      const currentPhase = phaseRef.current;
      const currentCompleted = completedInCycleRef.current;
      const currentSettings = settingsRef.current;

      const transition = getNextPhaseTransition(
        currentPhase,
        currentCompleted,
        currentSettings,
        { countCompletion }
      );

      if (transition.incrementDailyCount) {
        const updatedStats = recordCompletedPomodoro(
          getSafeStorage(),
          transition.completedWorkMinutes
        );
        setDailyStats(updatedStats);
      }

      const nextDuration = getPhaseDurationSeconds(transition.nextPhase, currentSettings);
      setPhase(transition.nextPhase);
      setCompletedWorkInCycle(transition.nextCompletedWorkInCycle);
      setTotalSeconds(nextDuration);
      setRemainingSeconds(nextDuration);
      setBannerPhase(transition.nextPhase);
      playPhaseChime(transition.nextPhase);

      if (allowAutoStart && autoStartNextRef.current) {
        setIsRunning(true);
        setSessionId((s) => s + 1);
      } else {
        setIsRunning(false);
      }
    },
    [playPhaseChime]
  );

  // Main countdown loop using wall-clock endTime for drift-free accuracy
  useEffect(() => {
    if (!isRunning) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      endTimeRef.current = null;
      return;
    }

    if (remainingSeconds <= 0) {
      performPhaseTransition(true, true);
      return;
    }

    endTimeRef.current = Date.now() + remainingSeconds * 1000;
    timerRef.current = setInterval(() => {
      if (endTimeRef.current === null) return;
      const left = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
      if (left <= 0) {
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
        endTimeRef.current = null;
        performPhaseTransition(true, true);
      } else {
        setRemainingSeconds((prev) => (prev === left ? prev : left));
      }
    }, 200);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRunning, sessionId, performPhaseTransition]);

  // Update browser tab title in real time with remaining time
  const phaseLabel =
    phase === 'work' ? txt.work : phase === 'shortBreak' ? txt.shortBreak : txt.longBreak;

  useEffect(() => {
    if (originalTitleRef.current === null) {
      originalTitleRef.current = document.title;
    }
    document.title = formatPomodoroDocumentTitle(remainingSeconds, phaseLabel);
  }, [remainingSeconds, phaseLabel]);

  useEffect(() => {
    return () => {
      if (originalTitleRef.current) {
        document.title = originalTitleRef.current;
      }
    };
  }, []);

  // Validation states for settings inputs
  const workCheck = parseDurationInput(workInput);
  const shortCheck = parseDurationInput(shortBreakInput);
  const longCheck = parseDurationInput(longBreakInput);
  const intervalCheck = parseIntervalInput(intervalInput);
  const hasDurationError = !workCheck.valid || !shortCheck.valid || !longCheck.valid;
  const hasIntervalError = !intervalCheck.valid;

  const applySettingField = (
    field: keyof PomodoroSettings,
    raw: string,
    parsed: { valid: boolean; value: number }
  ) => {
    if (field === 'workMinutes') setWorkInput(raw);
    if (field === 'shortBreakMinutes') setShortBreakInput(raw);
    if (field === 'longBreakMinutes') setLongBreakInput(raw);
    if (field === 'longBreakInterval') setIntervalInput(raw);

    if (!parsed.valid) return;

    const nextSettings: PomodoroSettings = {
      ...settings,
      [field]: parsed.value,
    };
    setSettings(nextSettings);

    if (field === 'longBreakInterval') {
      setCompletedWorkInCycle((prev) => Math.min(prev, parsed.value));
    }

    // If not running and user adjusted the active phase's duration, sync immediately
    if (!isRunning) {
      const affectsCurrent =
        (field === 'workMinutes' && phase === 'work') ||
        (field === 'shortBreakMinutes' && phase === 'shortBreak') ||
        (field === 'longBreakMinutes' && phase === 'longBreak');
      if (affectsCurrent) {
        const nextDur = getPhaseDurationSeconds(phase, nextSettings);
        setTotalSeconds(nextDur);
        setRemainingSeconds(nextDur);
      }
    }
  };

  const applyPreset = (preset: PomodoroSettings) => {
    setSettings(preset);
    setWorkInput(String(preset.workMinutes));
    setShortBreakInput(String(preset.shortBreakMinutes));
    setLongBreakInput(String(preset.longBreakMinutes));
    setIntervalInput(String(preset.longBreakInterval));
    setCompletedWorkInCycle((prev) => Math.min(prev, preset.longBreakInterval));
    if (!isRunning) {
      const nextDur = getPhaseDurationSeconds(phase, preset);
      setTotalSeconds(nextDur);
      setRemainingSeconds(nextDur);
    }
  };

  const handleToggleStartPause = () => {
    ensureAudioContext();
    setBannerPhase(null);
    if (isRunning) {
      setIsRunning(false);
    } else {
      if (remainingSeconds <= 0) {
        const dur = getPhaseDurationSeconds(phase, settings);
        setTotalSeconds(dur);
        setRemainingSeconds(dur);
      }
      setIsRunning(true);
      setSessionId((s) => s + 1);
    }
  };

  const handleReset = () => {
    setIsRunning(false);
    setBannerPhase(null);
    const dur = getPhaseDurationSeconds(phase, settings);
    setTotalSeconds(dur);
    setRemainingSeconds(dur);
  };

  const handleSkip = () => {
    ensureAudioContext();
    performPhaseTransition(false, false);
  };

  const handleSelectPhase = (target: PomodoroPhase) => {
    if (target === phase) return;
    setIsRunning(false);
    setBannerPhase(null);
    setPhase(target);
    const dur = getPhaseDurationSeconds(target, settings);
    setTotalSeconds(dur);
    setRemainingSeconds(dur);
  };

  const handleResetTodayStats = () => {
    const cleared: DailyPomodoroStats = {
      date: getLocalDateKey(),
      completedCount: 0,
      totalFocusMinutes: 0,
    };
    saveDailyStats(getSafeStorage(), cleared);
    setDailyStats(cleared);
  };

  // Ring geometry
  const ringRadius = 112;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const progressRatio = computeProgressRatio(remainingSeconds, totalSeconds);
  const progressPercent = Math.round(progressRatio * 100);
  const strokeDashoffset = ringCircumference * (1 - progressRatio);

  const style = PHASE_STYLES[phase];
  const isPausedMidway = !isRunning && remainingSeconds > 0 && remainingSeconds < totalSeconds;

  const currentRoundDisplay =
    phase === 'work'
      ? Math.min(completedWorkInCycle + 1, settings.longBreakInterval)
      : Math.max(1, Math.min(completedWorkInCycle, settings.longBreakInterval));

  const phaseDesc =
    phase === 'work'
      ? txt.phaseWorkDesc
      : phase === 'shortBreak'
        ? txt.phaseShortBreakDesc
        : txt.phaseLongBreakDesc;

  const bannerTitle =
    bannerPhase === 'work'
      ? txt.bannerStartWork
      : bannerPhase === 'longBreak'
        ? txt.bannerStartLongBreak
        : txt.bannerStartShortBreak;

  const bannerSub =
    bannerPhase === 'work'
      ? txt.bannerStartWorkSub
      : bannerPhase === 'longBreak'
        ? txt.bannerStartLongBreakSub
        : txt.bannerStartShortBreakSub;

  return (
    <ToolPage>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Large phase transition alert banner */}
        {bannerPhase && (
          <div
            role="status"
            aria-live="assertive"
            className={`rounded-2xl border-2 px-5 py-4 flex items-center justify-between gap-4 shadow-sm transition-all ${PHASE_STYLES[bannerPhase].bannerBg}`}
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-white/70 dark:bg-black/20 flex items-center justify-center flex-shrink-0">
                <BellRing className="w-6 h-6 animate-bounce" />
              </div>
              <div className="min-w-0">
                <div className="text-xl sm:text-2xl font-extrabold tracking-tight">
                  {bannerTitle}
                </div>
                <div className="text-xs sm:text-sm opacity-85 mt-0.5">{bannerSub}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setBannerPhase(null)}
              className="px-3 py-1.5 rounded-lg bg-white/70 dark:bg-black/25 hover:bg-white dark:hover:bg-black/40 text-xs font-semibold flex items-center gap-1 flex-shrink-0 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
              {txt.dismiss}
            </button>
          </div>
        )}

        {/* Main Timer Card */}
        <div className="bg-white dark:bg-slate-800 p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-700 flex flex-col items-center space-y-6">
          {/* Top bar: Phase Switcher & Audio Controls */}
          <div className="w-full flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-700/70">
              {(
                [
                  { id: 'work', label: txt.work, icon: Flame },
                  { id: 'shortBreak', label: txt.shortBreak, icon: Coffee },
                  { id: 'longBreak', label: txt.longBreak, icon: Sparkles },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = phase === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectPhase(item.id)}
                    className={`px-3 sm:px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                      active
                        ? PHASE_STYLES[item.id].tabActive
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  ensureAudioContext();
                  setSoundEnabled((v) => !v);
                }}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 text-xs font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5 transition-colors"
              >
                {soundEnabled ? (
                  <Volume2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                )}
                {soundEnabled ? txt.soundOn : txt.soundOff}
              </button>
              <button
                type="button"
                onClick={() => playPhaseChime(phase, true)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 text-xs font-medium text-slate-600 dark:text-slate-300 transition-colors"
              >
                {txt.testSound}
              </button>
            </div>
          </div>

          {/* Circular Progress Ring + Large Remaining Time */}
          <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center">
            <svg
              className="w-full h-full -rotate-90"
              viewBox="0 0 260 260"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progressPercent}
              aria-label={phaseLabel}
            >
              <circle
                cx="130"
                cy="130"
                r={ringRadius}
                fill="none"
                strokeWidth="12"
                className="stroke-slate-100 dark:stroke-slate-900"
              />
              <circle
                cx="130"
                cy="130"
                r={ringRadius}
                fill="none"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={strokeDashoffset}
                className={`${style.ringStroke} transition-[stroke-dashoffset] duration-300 ease-out`}
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border mb-2 ${style.badgeBg}`}
              >
                {phaseLabel}
              </span>
              <div
                className="text-5xl sm:text-6xl font-black font-mono tabular-nums tracking-tight text-slate-900 dark:text-slate-50"
                aria-live="polite"
              >
                {formatPomodoroTime(remainingSeconds)}
              </div>
              <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 font-medium">
                {txt.elapsedLabel} {progressPercent}% ·{' '}
                {txt.roundLabel
                  .replace('{current}', String(currentRoundDisplay))
                  .replace('{total}', String(settings.longBreakInterval))}
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 text-center">{phaseDesc}</p>

          {/* Cycle Dots */}
          <div className="flex flex-col items-center gap-2">
            <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
              {txt.cycleProgress} ({completedWorkInCycle} / {settings.longBreakInterval})
            </span>
            <div className="flex items-center gap-2 flex-wrap justify-center">
              {Array.from({ length: settings.longBreakInterval }).map((_, idx) => {
                const done = idx < completedWorkInCycle;
                const isCurrent = phase === 'work' && idx === completedWorkInCycle;
                return (
                  <span
                    key={idx}
                    className={`w-3.5 h-3.5 rounded-full border-2 transition-all ${
                      done
                        ? style.dotActive
                        : isCurrent
                          ? 'border-rose-400 bg-rose-100 dark:bg-rose-950/60 scale-110'
                          : 'border-slate-300 dark:border-slate-600 bg-transparent'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {/* Primary Controls */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleToggleStartPause}
              className={`px-7 py-3 rounded-xl text-sm font-semibold flex items-center gap-2 shadow-sm transition-colors ${
                isRunning ? 'bg-amber-600 hover:bg-amber-700 text-white' : style.primaryBtn
              }`}
            >
              {isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {isRunning ? txt.pause : isPausedMidway ? txt.resume : txt.start}
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              {txt.reset}
            </button>

            <button
              type="button"
              onClick={handleSkip}
              className="px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <SkipForward className="w-4 h-4" />
              {txt.skip}
            </button>
          </div>

          {/* Auto-start toggle */}
          <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoStartNext}
              onChange={(e) => setAutoStartNext(e.target.checked)}
              className="rounded border-slate-300 dark:border-slate-600 text-rose-600 focus:ring-rose-500"
            />
            <span>{txt.autoStartNext}</span>
          </label>
        </div>

        {/* Bottom Grid: Today Stats + Custom Settings */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Today's Stats Card */}
          <div className="lg:col-span-5 bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 flex flex-col justify-between space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-rose-500" />
                <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  {txt.todayStatsTitle}
                </h2>
              </div>
              <span className="text-xs font-mono text-slate-400">{dailyStats.date}</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/70 dark:border-rose-800/50">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {txt.completedToday}
                </div>
                <div className="mt-1.5 flex items-baseline gap-1">
                  <span className="text-3xl font-black font-mono text-rose-600 dark:text-rose-400">
                    {dailyStats.completedCount}
                  </span>
                  {txt.pomodoroUnit && (
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {txt.pomodoroUnit}
                    </span>
                  )}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-700/80">
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {txt.focusMinutesToday}
                </div>
                <div className="mt-1.5 flex items-baseline gap-1">
                  <span className="text-3xl font-black font-mono text-slate-800 dark:text-slate-100">
                    {dailyStats.totalFocusMinutes}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {txt.minutesUnit}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-700/70">
              <div className="flex items-center gap-1 flex-wrap">
                {Array.from({ length: Math.min(dailyStats.completedCount, 12) }).map((_, i) => (
                  <span
                    key={i}
                    className="w-2.5 h-2.5 rounded-full bg-rose-500 dark:bg-rose-400"
                    aria-hidden="true"
                  />
                ))}
                {dailyStats.completedCount > 12 && (
                  <span className="text-xs font-mono text-rose-500 ml-1">
                    +{dailyStats.completedCount - 12}
                  </span>
                )}
              </div>
              {dailyStats.completedCount > 0 && (
                <button
                  type="button"
                  onClick={handleResetTodayStats}
                  className="text-xs text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 flex items-center gap-1 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {txt.resetStats}
                </button>
              )}
            </div>
          </div>

          {/* Custom Settings Card */}
          <div className="lg:col-span-7 bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  {txt.settingsTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => applyPreset(DEFAULT_POMODORO_SETTINGS)}
                className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 transition-colors"
              >
                {txt.resetDefaults}
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {txt.workMinutesLabel}
                </span>
                <input
                  type="number"
                  min={MIN_DURATION_MINUTES}
                  max={MAX_DURATION_MINUTES}
                  inputMode="numeric"
                  value={workInput}
                  onChange={(e) =>
                    applySettingField(
                      'workMinutes',
                      e.target.value,
                      parseDurationInput(e.target.value)
                    )
                  }
                  className="w-full px-3 py-2 text-center font-mono text-sm font-semibold rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {txt.shortBreakMinutesLabel}
                </span>
                <input
                  type="number"
                  min={MIN_DURATION_MINUTES}
                  max={MAX_DURATION_MINUTES}
                  inputMode="numeric"
                  value={shortBreakInput}
                  onChange={(e) =>
                    applySettingField(
                      'shortBreakMinutes',
                      e.target.value,
                      parseDurationInput(e.target.value)
                    )
                  }
                  className="w-full px-3 py-2 text-center font-mono text-sm font-semibold rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {txt.longBreakMinutesLabel}
                </span>
                <input
                  type="number"
                  min={MIN_DURATION_MINUTES}
                  max={MAX_DURATION_MINUTES}
                  inputMode="numeric"
                  value={longBreakInput}
                  onChange={(e) =>
                    applySettingField(
                      'longBreakMinutes',
                      e.target.value,
                      parseDurationInput(e.target.value)
                    )
                  }
                  className="w-full px-3 py-2 text-center font-mono text-sm font-semibold rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {txt.longBreakIntervalLabel}
                </span>
                <input
                  type="number"
                  min={MIN_LONG_BREAK_INTERVAL}
                  max={MAX_LONG_BREAK_INTERVAL}
                  inputMode="numeric"
                  value={intervalInput}
                  onChange={(e) =>
                    applySettingField(
                      'longBreakInterval',
                      e.target.value,
                      parseIntervalInput(e.target.value)
                    )
                  }
                  className="w-full px-3 py-2 text-center font-mono text-sm font-semibold rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </label>
            </div>

            {(hasDurationError || hasIntervalError) && (
              <div
                role="alert"
                className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 rounded-lg px-3 py-2"
              >
                <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                <span>{hasDurationError ? txt.errDurationRange : txt.errIntervalRange}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
              <span>
                {txt.minutesRangeHint} · {txt.intervalRangeHint}
              </span>
              {isRunning && <span className="text-amber-500">{txt.settingsLockedHint}</span>}
            </div>

            {/* Quick Presets */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-[11px] font-medium text-slate-400">{txt.presetsTitle}:</span>
              <button
                type="button"
                onClick={() =>
                  applyPreset({
                    workMinutes: 25,
                    shortBreakMinutes: 5,
                    longBreakMinutes: 15,
                    longBreakInterval: 4,
                  })
                }
                className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 text-xs font-medium text-slate-700 dark:text-slate-300 transition-colors"
              >
                {txt.presetClassic}
              </button>
              <button
                type="button"
                onClick={() =>
                  applyPreset({
                    workMinutes: 50,
                    shortBreakMinutes: 10,
                    longBreakMinutes: 20,
                    longBreakInterval: 4,
                  })
                }
                className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 text-xs font-medium text-slate-700 dark:text-slate-300 transition-colors"
              >
                {txt.presetDeep}
              </button>
              <button
                type="button"
                onClick={() =>
                  applyPreset({
                    workMinutes: 15,
                    shortBreakMinutes: 3,
                    longBreakMinutes: 10,
                    longBreakInterval: 4,
                  })
                }
                className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 text-xs font-medium text-slate-700 dark:text-slate-300 transition-colors"
              >
                {txt.presetSprint}
              </button>
            </div>
          </div>
        </div>
      </div>
    </ToolPage>
  );
}
