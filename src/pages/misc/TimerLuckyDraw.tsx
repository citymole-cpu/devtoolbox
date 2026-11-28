import React, { useState, useEffect, useRef, useCallback } from 'react';
import ToolPage from '../../components/ToolPage';
import { useI18n } from '../../components/I18nProvider';
import { countdownTranslations, type CountdownTranslation } from '../../lib/i18n';
import {
  Timer,
  Play,
  Pause,
  RotateCcw,
  Shuffle,
  Flag,
  Award,
  Sparkles,
  Maximize2,
  Minimize2,
  BellRing,
  AlertCircle,
  X,
} from 'lucide-react';

export type CountdownErrorKey =
  | 'errInvalidNumber'
  | 'errHoursRange'
  | 'errMinutesRange'
  | 'errSecondsRange'
  | 'errZeroDuration';

export interface CountdownValidationResult {
  valid: boolean;
  errorKey: CountdownErrorKey | null;
  totalSeconds: number;
}

export function validateCountdownInput(
  hoursStr: string,
  minutesStr: string,
  secondsStr: string
): CountdownValidationResult {
  const hRaw = hoursStr.trim() === '' ? '0' : hoursStr.trim();
  const mRaw = minutesStr.trim() === '' ? '0' : minutesStr.trim();
  const sRaw = secondsStr.trim() === '' ? '0' : secondsStr.trim();

  if (!/^\d+$/.test(hRaw) || !/^\d+$/.test(mRaw) || !/^\d+$/.test(sRaw)) {
    return { valid: false, errorKey: 'errInvalidNumber', totalSeconds: 0 };
  }

  const h = Number(hRaw);
  const m = Number(mRaw);
  const s = Number(sRaw);

  if (h < 0 || h > 23) {
    return { valid: false, errorKey: 'errHoursRange', totalSeconds: 0 };
  }
  if (m < 0 || m > 59) {
    return { valid: false, errorKey: 'errMinutesRange', totalSeconds: 0 };
  }
  if (s < 0 || s > 59) {
    return { valid: false, errorKey: 'errSecondsRange', totalSeconds: 0 };
  }

  const totalSeconds = h * 3600 + m * 60 + s;
  if (totalSeconds <= 0) {
    return { valid: false, errorKey: 'errZeroDuration', totalSeconds: 0 };
  }

  return { valid: true, errorKey: null, totalSeconds };
}

export function formatCountdown(remainSeconds: number, totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(remainSeconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (totalSeconds >= 3600 || h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function computeElapsedProgress(remainSeconds: number, totalSeconds: number): number {
  if (totalSeconds <= 0) return 0;
  const elapsed = Math.min(totalSeconds, Math.max(0, totalSeconds - remainSeconds));
  return (elapsed / totalSeconds) * 100;
}

export default function TimerLuckyDraw() {
  const { language } = useI18n();
  const cdText: CountdownTranslation = countdownTranslations[language] || countdownTranslations['zh-CN'];

  const [activeTab, setActiveTab] = useState<'stopwatch' | 'countdown' | 'lucky'>('stopwatch');

  // 秒表状态
  const [swTime, setSwTime] = useState<number>(0);
  const [swRunning, setSwRunning] = useState<boolean>(false);
  const [laps, setLaps] = useState<number[]>([]);
  const swRef = useRef<any>(null);

  useEffect(() => {
    if (swRunning) {
      const start = performance.now() - swTime;
      swRef.current = setInterval(() => {
        setSwTime(Math.round(performance.now() - start));
      }, 10);
    } else {
      clearInterval(swRef.current);
    }
    return () => clearInterval(swRef.current);
  }, [swRunning]);

  const addLap = () => {
    setLaps([swTime, ...laps]);
  };

  const resetSw = () => {
    setSwRunning(false);
    setSwTime(0);
    setLaps([]);
  };

  const formatMs = (ms: number) => {
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    const milliseconds = Math.floor((ms % 1000) / 10);
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(
      milliseconds
    ).padStart(2, '0')}`;
  };

  // 倒计时状态
  const [cdTotal, setCdTotal] = useState<number>(180);
  const [cdRemain, setCdRemain] = useState<number>(180);
  const [cdRunning, setCdRunning] = useState<boolean>(false);
  const [cdSessionId, setCdSessionId] = useState<number>(0);
  const [cdTimeUp, setCdTimeUp] = useState<boolean>(false);
  const [cdFullscreen, setCdFullscreen] = useState<boolean>(false);
  const [customHours, setCustomHours] = useState<string>('0');
  const [customMinutes, setCustomMinutes] = useState<string>('3');
  const [customSeconds, setCustomSeconds] = useState<string>('0');

  const cdRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const cdEndTimeRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const customValidation = validateCountdownInput(customHours, customMinutes, customSeconds);
  const elapsedPercent = computeElapsedProgress(cdRemain, cdTotal);
  const elapsedPercentInt = Math.round(elapsedPercent);
  const isWarning = cdRemain <= 10 && cdRemain > 0;

  const ensureAudioContext = useCallback(() => {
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

  const playTimeUpBeeps = useCallback(() => {
    try {
      const ctx = ensureAudioContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const beepOffsets = [0, 0.36, 0.72];
      beepOffsets.forEach((offset) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, now + offset);
        gain.gain.setValueAtTime(0.001, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.28, now + offset + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.24);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.25);
      });
    } catch {
      // Ignore audio errors in restricted environments
    }
  }, [ensureAudioContext]);

  useEffect(() => {
    if (!cdRunning) {
      if (cdRef.current) {
        clearInterval(cdRef.current);
        cdRef.current = null;
      }
      cdEndTimeRef.current = null;
      return;
    }

    if (cdRemain <= 0) {
      setCdRunning(false);
      return;
    }

    cdEndTimeRef.current = Date.now() + cdRemain * 1000;
    cdRef.current = setInterval(() => {
      if (cdEndTimeRef.current === null) return;
      const left = Math.max(0, Math.ceil((cdEndTimeRef.current - Date.now()) / 1000));
      if (left <= 0) {
        if (cdRef.current) {
          clearInterval(cdRef.current);
          cdRef.current = null;
        }
        cdEndTimeRef.current = null;
        setCdRemain(0);
        setCdRunning(false);
        setCdTimeUp(true);
        playTimeUpBeeps();
      } else {
        setCdRemain((prev) => (prev === left ? prev : left));
      }
    }, 200);

    return () => {
      if (cdRef.current) {
        clearInterval(cdRef.current);
        cdRef.current = null;
      }
    };
  }, [cdRunning, cdSessionId, playTimeUpBeeps]);

  const enterFullscreen = useCallback(() => {
    setCdFullscreen(true);
    try {
      if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    } catch {
      // Fallback to CSS fullscreen overlay
    }
  }, []);

  const exitFullscreen = useCallback(() => {
    setCdFullscreen(false);
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    } catch {
      // Ignore exit errors
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (cdTimeUp) {
          setCdTimeUp(false);
        } else if (cdFullscreen) {
          exitFullscreen();
        }
      }
    };
    const onFullscreenChange = () => {
      if (!document.fullscreenElement) {
        setCdFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('fullscreenchange', onFullscreenChange);
    };
  }, [cdTimeUp, cdFullscreen, exitFullscreen]);

  const handleCustomChange = (field: 'h' | 'm' | 's', value: string) => {
    const nextH = field === 'h' ? value : customHours;
    const nextM = field === 'm' ? value : customMinutes;
    const nextS = field === 's' ? value : customSeconds;

    if (field === 'h') setCustomHours(value);
    if (field === 'm') setCustomMinutes(value);
    if (field === 's') setCustomSeconds(value);

    setCdTimeUp(false);
    const check = validateCountdownInput(nextH, nextM, nextS);
    if (check.valid) {
      setCdTotal(check.totalSeconds);
      setCdRemain(check.totalSeconds);
    }
  };

  const startCountdown = (mins: number) => {
    ensureAudioContext();
    const total = mins * 60;
    setCustomHours('0');
    setCustomMinutes(String(mins));
    setCustomSeconds('0');
    setCdTimeUp(false);
    setCdTotal(total);
    setCdRemain(total);
    setCdRunning(true);
    setCdSessionId((n) => n + 1);
  };

  const handleToggleCountdown = () => {
    if (cdRunning) {
      setCdRunning(false);
      return;
    }
    if (!customValidation.valid) return;
    ensureAudioContext();
    setCdTimeUp(false);
    if (cdRemain <= 0) {
      setCdTotal(customValidation.totalSeconds);
      setCdRemain(customValidation.totalSeconds);
    }
    setCdRunning(true);
    setCdSessionId((n) => n + 1);
  };

  const handleResetCountdown = () => {
    setCdRunning(false);
    setCdTimeUp(false);
    const target = customValidation.valid ? customValidation.totalSeconds : cdTotal;
    setCdTotal(target);
    setCdRemain(target);
  };

  const handleRestartAfterTimeUp = () => {
    ensureAudioContext();
    setCdTimeUp(false);
    const target = customValidation.valid ? customValidation.totalSeconds : cdTotal;
    setCdTotal(target);
    setCdRemain(target);
    setCdRunning(true);
    setCdSessionId((n) => n + 1);
  };

  // 随机点名抽签状态
  const [namesText, setNamesText] = useState<string>(
    '张三\n李四\n王五\n赵六\n钱七\n孙八\n周九\n吴十'
  );
  const [pickedName, setPickedName] = useState<string | null>(null);
  const [isRolling, setIsRolling] = useState<boolean>(false);
  const [pickedHistory, setPickedHistory] = useState<string[]>([]);

  const rollLucky = () => {
    const list = namesText.split('\n').map((n) => n.trim()).filter(Boolean);
    if (list.length === 0) return;

    setIsRolling(true);
    let count = 0;
    const interval = setInterval(() => {
      const rand = list[Math.floor(Math.random() * list.length)];
      setPickedName(rand);
      count++;
      if (count > 25) {
        clearInterval(interval);
        setIsRolling(false);
        const finalPicked = list[Math.floor(Math.random() * list.length)];
        setPickedName(finalPicked);
        setPickedHistory((prev) => [finalPicked, ...prev]);
      }
    }, 60);
  };

  return (
    <ToolPage
      title="高精秒表、倒计时器与随机点名抽签器"
      description="毫秒级多圈计次秒表、会议演讲倒计时器、随机抽签互动点名与幸运转盘"
    >
      <div className="space-y-6">
        {/* 顶部 Tab */}
        <div className="bg-white dark:bg-slate-800 p-3 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-wrap items-center gap-2">
          {[
            { key: 'stopwatch', label: '高精计次秒表 (Stopwatch)' },
            { key: 'countdown', label: '会议发言倒计时 (Timer)' },
            { key: 'lucky', label: '随机点名与抽签互动器 (Lucky Draw)' },
          ].map((t) => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key as any)}
              className={`px-3 py-1.5 text-xs rounded-lg font-medium border transition-colors ${
                activeTab === t.key
                  ? 'bg-blue-50 dark:bg-blue-900/40 border-blue-500 text-blue-600 dark:text-blue-400'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* 秒表 */}
        {activeTab === 'stopwatch' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-800 p-8 rounded-2xl border border-slate-200 dark:border-slate-700 flex flex-col items-center justify-center space-y-6">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest">
                毫秒级高精度计时
              </span>
              <div className="text-6xl font-black font-mono text-slate-800 dark:text-slate-100">
                {formatMs(swTime)}
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={() => setSwRunning(!swRunning)}
                  className={`px-6 py-2.5 rounded-xl font-medium text-xs flex items-center gap-2 shadow-sm transition-colors ${
                    swRunning
                      ? 'bg-amber-600 hover:bg-amber-700 text-white'
                      : 'bg-blue-600 hover:bg-blue-700 text-white'
                  }`}
                >
                  {swRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  {swRunning ? '暂停计时' : '开始计时'}
                </button>
                <button
                  onClick={addLap}
                  disabled={!swRunning}
                  className="px-4 py-2.5 rounded-xl font-medium text-xs border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 text-slate-700 dark:text-slate-300 flex items-center gap-1.5 transition-colors disabled:opacity-30"
                >
                  <Flag className="w-3.5 h-3.5" />
                  计次 (Lap)
                </button>
                <button
                  onClick={resetSw}
                  className="px-4 py-2.5 rounded-xl font-medium text-xs border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 text-slate-700 dark:text-slate-300 flex items-center gap-1.5 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  复位
                </button>
              </div>
            </div>

            {/* 计次记录表 */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
              <div className="p-3 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-400">
                计次圈数列表 ({laps.length})
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {laps.length === 0 ? (
                  <div className="p-8 text-center text-slate-400">暂无计次，点击“计次”记录圈速</div>
                ) : (
                  laps.map((lap, idx) => (
                    <div key={idx} className="p-3 flex justify-between items-center font-mono">
                      <span className="text-slate-400">第 {laps.length - idx} 圈</span>
                      <span className="font-bold text-slate-700 dark:text-slate-200">{formatMs(lap)}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* 倒计时 */}
        {activeTab === 'countdown' && (
          <div className="bg-white dark:bg-slate-800 p-6 sm:p-8 rounded-2xl border border-slate-200 dark:border-slate-700 flex flex-col items-center justify-center space-y-6">
            <div className="w-full flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest">
                {cdText.subtitle}
              </span>
              <button
                type="button"
                onClick={enterFullscreen}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 text-xs font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1.5 transition-colors"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                {cdText.fullscreen}
              </button>
            </div>

            {/* 倒计时大数字 */}
            <div
              className={`text-6xl sm:text-7xl font-black font-mono tabular-nums tracking-tight transition-colors ${
                isWarning
                  ? 'text-rose-600 dark:text-rose-500 animate-pulse'
                  : 'text-slate-800 dark:text-slate-100'
              }`}
              aria-live="polite"
            >
              {formatCountdown(cdRemain, cdTotal)}
            </div>

            {/* 进度指示条 */}
            <div className="w-full max-w-md space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-mono">
                <span>
                  {cdText.elapsedProgress}: {elapsedPercentInt}%
                </span>
                <span>
                  {cdText.remaining}: {formatCountdown(cdRemain, cdTotal)}
                </span>
              </div>
              <div
                className="w-full h-3 rounded-full bg-slate-100 dark:bg-slate-900 overflow-hidden border border-slate-200/70 dark:border-slate-700/70"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={elapsedPercentInt}
              >
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    isWarning || cdTimeUp
                      ? 'bg-rose-600'
                      : 'bg-gradient-to-r from-blue-500 to-indigo-500'
                  }`}
                  style={{ width: `${elapsedPercent.toFixed(2)}%` }}
                />
              </div>
            </div>

            {/* 自定义时长输入：时 / 分 / 秒 */}
            <div className="w-full max-w-md bg-slate-50 dark:bg-slate-900/60 p-4 rounded-xl border border-slate-200 dark:border-slate-700/80 space-y-3">
              <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {cdText.customDuration}
              </div>
              <div className="grid grid-cols-3 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {cdText.hours}
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={customHours}
                    disabled={cdRunning}
                    onChange={(e) => handleCustomChange('h', e.target.value)}
                    placeholder="0"
                    className="w-full px-3 py-2 text-center font-mono text-sm font-semibold rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {cdText.minutes}
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={customMinutes}
                    disabled={cdRunning}
                    onChange={(e) => handleCustomChange('m', e.target.value)}
                    placeholder="3"
                    className="w-full px-3 py-2 text-center font-mono text-sm font-semibold rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {cdText.seconds}
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={customSeconds}
                    disabled={cdRunning}
                    onChange={(e) => handleCustomChange('s', e.target.value)}
                    placeholder="0"
                    className="w-full px-3 py-2 text-center font-mono text-sm font-semibold rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                  />
                </label>
              </div>
              {!customValidation.valid && customValidation.errorKey && (
                <div
                  role="alert"
                  className="flex items-center gap-1.5 text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 rounded-lg px-3 py-2"
                >
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>{cdText[customValidation.errorKey]}</span>
                </div>
              )}
            </div>

            {/* 快捷预设 */}
            <div className="flex flex-col items-center gap-2">
              <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
                {cdText.presetsLabel}
              </span>
              <div className="flex flex-wrap gap-2 justify-center">
                {[1, 3, 5, 10, 15, 20].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => startCountdown(mins)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 text-xs font-medium text-slate-700 dark:text-slate-300 transition-colors"
                  >
                    {cdText.presetMinute.replace('{n}', String(mins))}
                  </button>
                ))}
              </div>
            </div>

            {/* 控制按钮 */}
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleToggleCountdown}
                disabled={!cdRunning && !customValidation.valid}
                className={`px-6 py-2.5 text-white text-xs font-medium rounded-xl flex items-center gap-2 shadow-sm transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                  cdRunning
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                {cdRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {cdRunning
                  ? cdText.pause
                  : cdRemain > 0 && cdRemain < cdTotal
                    ? cdText.resume
                    : cdText.start}
              </button>
              <button
                type="button"
                onClick={handleResetCountdown}
                className="px-4 py-2.5 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50 text-slate-700 dark:text-slate-300 text-xs font-medium rounded-xl flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {cdText.reset}
              </button>
            </div>
          </div>
        )}

        {/* 随机点名抽签 */}
        {activeTab === 'lucky' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-800 p-5 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
              <label className="text-xs font-semibold text-slate-500 block">
                参与点名/抽奖名单 (每行一个姓名或序号)
              </label>
              <textarea
                value={namesText}
                onChange={(e) => setNamesText(e.target.value)}
                rows={8}
                className="w-full p-3 font-mono text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none"
              />
              <button
                onClick={rollLucky}
                disabled={isRolling}
                className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 shadow-lg transition-transform active:scale-95 disabled:opacity-50"
              >
                <Shuffle className="w-4 h-4" />
                {isRolling ? '正在极速随机抽取...' : '开始随机点名 / 抽签'}
              </button>
            </div>

            <div className="bg-white dark:bg-slate-800 p-8 rounded-2xl border border-slate-200 dark:border-slate-700 flex flex-col items-center justify-center space-y-4">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest">
                抽选结果揭晓
              </span>
              <div
                className={`text-5xl font-black text-center min-h-[64px] flex items-center justify-center text-blue-600 dark:text-blue-400 transition-transform ${
                  isRolling ? 'scale-110 opacity-70' : 'scale-100'
                }`}
              >
                {pickedName || '等待抽取'}
              </div>

              {pickedHistory.length > 0 && (
                <div className="w-full pt-4 border-t border-slate-100 dark:border-slate-700/60 space-y-1">
                  <span className="text-[11px] text-slate-400 block mb-1">历史抽选记录:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {pickedHistory.map((h, i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 rounded-full text-xs bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 font-medium"
                      >
                        {h}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 大屏全屏显示模式 */}
      {cdFullscreen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950 text-white flex flex-col items-center justify-center p-6 sm:p-10 space-y-8"
          role="dialog"
          aria-modal="true"
          aria-label={cdText.fullscreen}
        >
          <div className="w-full max-w-4xl flex items-center justify-between">
            <span className="text-xs sm:text-sm font-semibold text-slate-400 uppercase tracking-widest">
              {cdText.subtitle}
            </span>
            <button
              type="button"
              onClick={exitFullscreen}
              className="px-4 py-2 rounded-xl border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs sm:text-sm font-medium flex items-center gap-2 transition-colors"
            >
              <Minimize2 className="w-4 h-4" />
              {cdText.exitFullscreen}
            </button>
          </div>

          <div
            className={`text-7xl sm:text-9xl md:text-[10rem] leading-none font-black font-mono tabular-nums tracking-tight transition-colors ${
              isWarning ? 'text-rose-500 animate-pulse' : 'text-white'
            }`}
          >
            {formatCountdown(cdRemain, cdTotal)}
          </div>

          <div className="w-full max-w-2xl space-y-2">
            <div className="flex items-center justify-between text-xs sm:text-sm text-slate-400 font-mono">
              <span>
                {cdText.elapsedProgress}: {elapsedPercentInt}%
              </span>
              <span>
                {cdText.remaining}: {formatCountdown(cdRemain, cdTotal)}
              </span>
            </div>
            <div className="w-full h-4 rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isWarning || cdTimeUp
                    ? 'bg-rose-500'
                    : 'bg-gradient-to-r from-blue-500 to-indigo-400'
                }`}
                style={{ width: `${elapsedPercent.toFixed(2)}%` }}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={handleToggleCountdown}
              disabled={!cdRunning && !customValidation.valid}
              className={`px-8 py-3.5 text-white text-sm font-semibold rounded-xl flex items-center gap-2 shadow-lg transition-colors disabled:opacity-40 ${
                cdRunning
                  ? 'bg-amber-600 hover:bg-amber-700'
                  : 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              {cdRunning ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
              {cdRunning
                ? cdText.pause
                : cdRemain > 0 && cdRemain < cdTotal
                  ? cdText.resume
                  : cdText.start}
            </button>
            <button
              type="button"
              onClick={handleResetCountdown}
              className="px-6 py-3.5 border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 text-sm font-semibold rounded-xl flex items-center gap-2 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              {cdText.reset}
            </button>
          </div>

          <p className="text-xs text-slate-500">{cdText.fullscreenHint}</p>
        </div>
      )}

      {/* 归零全屏闪烁“时间到”提示 */}
      {cdTimeUp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="alertdialog"
          aria-modal="true"
          aria-label={cdText.timeUpTitle}
          onClick={() => setCdTimeUp(false)}
        >
          <div className="absolute inset-0 bg-rose-600/85 dark:bg-rose-900/90 backdrop-blur-sm animate-pulse" />
          <div
            className="relative z-10 w-full max-w-md bg-white dark:bg-slate-900 border-4 border-rose-500 rounded-3xl p-8 shadow-2xl flex flex-col items-center text-center space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-16 h-16 rounded-full bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-400 flex items-center justify-center animate-bounce">
              <BellRing className="w-9 h-9" />
            </div>
            <div className="space-y-2">
              <h2 className="text-4xl sm:text-5xl font-black text-rose-600 dark:text-rose-400 tracking-tight">
                {cdText.timeUpTitle}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {cdText.timeUpSubtitle}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCdTimeUp(false)}
                className="px-6 py-2.5 bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold rounded-xl flex items-center gap-1.5 shadow-md transition-colors"
              >
                <X className="w-4 h-4" />
                {cdText.dismissAlert}
              </button>
              <button
                type="button"
                onClick={handleRestartAfterTimeUp}
                className="px-5 py-2.5 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-semibold rounded-xl flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                {cdText.restartTimer}
              </button>
            </div>
            <p className="text-xs text-slate-400">{cdText.dismissAnyHint}</p>
          </div>
        </div>
      )}
    </ToolPage>
  );
}

