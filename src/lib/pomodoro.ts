export type PomodoroPhase = 'work' | 'shortBreak' | 'longBreak';

export interface PomodoroSettings {
  workMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  longBreakInterval: number;
}

export interface PomodoroTransitionResult {
  nextPhase: PomodoroPhase;
  nextCompletedWorkInCycle: number;
  incrementDailyCount: boolean;
  completedWorkMinutes: number;
}

export interface DailyPomodoroStats {
  date: string;
  completedCount: number;
  totalFocusMinutes: number;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const MIN_DURATION_MINUTES = 1;
export const MAX_DURATION_MINUTES = 120;
export const MIN_LONG_BREAK_INTERVAL = 1;
export const MAX_LONG_BREAK_INTERVAL = 12;

export const DEFAULT_POMODORO_SETTINGS: PomodoroSettings = {
  workMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  longBreakInterval: 4,
};

export const POMODORO_STATS_STORAGE_KEY = 'devtoolbox_pomodoro_daily_stats';
export const POMODORO_SETTINGS_STORAGE_KEY = 'devtoolbox_pomodoro_settings';

export function clampDurationMinutes(value: number): number {
  if (!Number.isFinite(value)) return MIN_DURATION_MINUTES;
  const rounded = Math.round(value);
  return Math.min(MAX_DURATION_MINUTES, Math.max(MIN_DURATION_MINUTES, rounded));
}

export function clampLongBreakInterval(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_POMODORO_SETTINGS.longBreakInterval;
  const rounded = Math.round(value);
  return Math.min(MAX_LONG_BREAK_INTERVAL, Math.max(MIN_LONG_BREAK_INTERVAL, rounded));
}

export function sanitizePomodoroSettings(
  partial: Partial<PomodoroSettings> | null | undefined
): PomodoroSettings {
  if (!partial) return { ...DEFAULT_POMODORO_SETTINGS };
  return {
    workMinutes:
      typeof partial.workMinutes === 'number' && Number.isFinite(partial.workMinutes)
        ? clampDurationMinutes(partial.workMinutes)
        : DEFAULT_POMODORO_SETTINGS.workMinutes,
    shortBreakMinutes:
      typeof partial.shortBreakMinutes === 'number' && Number.isFinite(partial.shortBreakMinutes)
        ? clampDurationMinutes(partial.shortBreakMinutes)
        : DEFAULT_POMODORO_SETTINGS.shortBreakMinutes,
    longBreakMinutes:
      typeof partial.longBreakMinutes === 'number' && Number.isFinite(partial.longBreakMinutes)
        ? clampDurationMinutes(partial.longBreakMinutes)
        : DEFAULT_POMODORO_SETTINGS.longBreakMinutes,
    longBreakInterval:
      typeof partial.longBreakInterval === 'number' && Number.isFinite(partial.longBreakInterval)
        ? clampLongBreakInterval(partial.longBreakInterval)
        : DEFAULT_POMODORO_SETTINGS.longBreakInterval,
  };
}

export function parseDurationInput(raw: string): { valid: boolean; value: number } {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) {
    return { valid: false, value: 0 };
  }
  const num = Number(trimmed);
  if (num < MIN_DURATION_MINUTES || num > MAX_DURATION_MINUTES) {
    return { valid: false, value: num };
  }
  return { valid: true, value: num };
}

export function parseIntervalInput(raw: string): { valid: boolean; value: number } {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) {
    return { valid: false, value: 0 };
  }
  const num = Number(trimmed);
  if (num < MIN_LONG_BREAK_INTERVAL || num > MAX_LONG_BREAK_INTERVAL) {
    return { valid: false, value: num };
  }
  return { valid: true, value: num };
}

export function getPhaseDurationSeconds(
  phase: PomodoroPhase,
  settings: PomodoroSettings
): number {
  switch (phase) {
    case 'work':
      return clampDurationMinutes(settings.workMinutes) * 60;
    case 'shortBreak':
      return clampDurationMinutes(settings.shortBreakMinutes) * 60;
    case 'longBreak':
      return clampDurationMinutes(settings.longBreakMinutes) * 60;
  }
}

export function formatPomodoroTime(remainingSeconds: number): string {
  const safe = Math.max(0, Math.floor(remainingSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function computeProgressRatio(
  remainingSeconds: number,
  totalSeconds: number
): number {
  if (totalSeconds <= 0) return 0;
  const elapsed = Math.min(totalSeconds, Math.max(0, totalSeconds - remainingSeconds));
  return elapsed / totalSeconds;
}

export function getNextPhaseTransition(
  currentPhase: PomodoroPhase,
  completedWorkInCycle: number,
  settings: PomodoroSettings,
  options: { countCompletion?: boolean } = {}
): PomodoroTransitionResult {
  const countCompletion = options.countCompletion ?? true;
  const interval = clampLongBreakInterval(settings.longBreakInterval);
  const safeCompleted = Math.max(0, Math.floor(completedWorkInCycle));

  if (currentPhase === 'work') {
    const nextCount = safeCompleted + 1;
    const isLongBreak = nextCount >= interval;
    return {
      nextPhase: isLongBreak ? 'longBreak' : 'shortBreak',
      nextCompletedWorkInCycle: isLongBreak ? interval : nextCount,
      incrementDailyCount: countCompletion,
      completedWorkMinutes: countCompletion ? clampDurationMinutes(settings.workMinutes) : 0,
    };
  }

  if (currentPhase === 'longBreak') {
    return {
      nextPhase: 'work',
      nextCompletedWorkInCycle: 0,
      incrementDailyCount: false,
      completedWorkMinutes: 0,
    };
  }

  // shortBreak -> work
  return {
    nextPhase: 'work',
    nextCompletedWorkInCycle: safeCompleted >= interval ? 0 : safeCompleted,
    incrementDailyCount: false,
    completedWorkMinutes: 0,
  };
}

export function getLocalDateKey(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function loadDailyStats(
  storage: Pick<StorageLike, 'getItem'> | null | undefined,
  now: Date = new Date()
): DailyPomodoroStats {
  const today = getLocalDateKey(now);
  const empty: DailyPomodoroStats = {
    date: today,
    completedCount: 0,
    totalFocusMinutes: 0,
  };
  if (!storage) return empty;
  try {
    const raw = storage.getItem(POMODORO_STATS_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<DailyPomodoroStats>;
    if (!parsed || parsed.date !== today) {
      return empty;
    }
    const completedCount =
      typeof parsed.completedCount === 'number' && Number.isFinite(parsed.completedCount) && parsed.completedCount >= 0
        ? Math.floor(parsed.completedCount)
        : 0;
    const totalFocusMinutes =
      typeof parsed.totalFocusMinutes === 'number' && Number.isFinite(parsed.totalFocusMinutes) && parsed.totalFocusMinutes >= 0
        ? Math.floor(parsed.totalFocusMinutes)
        : 0;
    return {
      date: today,
      completedCount,
      totalFocusMinutes,
    };
  } catch {
    return empty;
  }
}

export function saveDailyStats(
  storage: Pick<StorageLike, 'setItem'> | null | undefined,
  stats: DailyPomodoroStats
): void {
  if (!storage) return;
  try {
    storage.setItem(POMODORO_STATS_STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota or privacy mode errors
  }
}

export function recordCompletedPomodoro(
  storage: StorageLike | null | undefined,
  focusMinutes: number,
  now: Date = new Date()
): DailyPomodoroStats {
  const current = loadDailyStats(storage, now);
  const next: DailyPomodoroStats = {
    date: getLocalDateKey(now),
    completedCount: current.completedCount + 1,
    totalFocusMinutes: current.totalFocusMinutes + Math.max(0, Math.round(focusMinutes)),
  };
  saveDailyStats(storage, next);
  return next;
}

export function loadPomodoroSettings(
  storage: Pick<StorageLike, 'getItem'> | null | undefined
): PomodoroSettings {
  if (!storage) return { ...DEFAULT_POMODORO_SETTINGS };
  try {
    const raw = storage.getItem(POMODORO_SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_POMODORO_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<PomodoroSettings>;
    return sanitizePomodoroSettings(parsed);
  } catch {
    return { ...DEFAULT_POMODORO_SETTINGS };
  }
}

export function savePomodoroSettings(
  storage: Pick<StorageLike, 'setItem'> | null | undefined,
  settings: PomodoroSettings
): void {
  if (!storage) return;
  try {
    storage.setItem(POMODORO_SETTINGS_STORAGE_KEY, JSON.stringify(sanitizePomodoroSettings(settings)));
  } catch {
    // Ignore storage errors
  }
}

export function formatPomodoroDocumentTitle(
  remainingSeconds: number,
  phaseLabel: string,
  siteName = 'DevToolBox'
): string {
  return `${formatPomodoroTime(remainingSeconds)} · ${phaseLabel} - ${siteName}`;
}
