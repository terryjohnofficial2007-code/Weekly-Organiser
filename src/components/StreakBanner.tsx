import React, { useMemo } from 'react';
import { ArrowRight, Check, Shield } from 'lucide-react';
import type { ComebackStatus } from '../lib/progressEngine';
import { computeStreakSummary } from '../lib/utils';
import type { DailyCompletionRecord, StreakSettings } from '../types/planner';
import { getFlameStageInfo, StreakFire } from './StreakFire';

interface StreakBannerProps {
  history: Record<string, DailyCompletionRecord>;
  settings: StreakSettings;
  comeback?: ComebackStatus;
  onFreezeYesterday: () => void;
  onOpenProgress?: () => void;
  onQuickComebackFocus?: () => void;
  highlightLevelUp?: boolean;
}

export const StreakBanner: React.FC<StreakBannerProps> = ({
  history,
  settings,
  comeback,
  onFreezeYesterday,
  onOpenProgress,
  onQuickComebackFocus,
  highlightLevelUp = false,
}) => {
  const summary = useMemo(
    () => computeStreakSummary(history, settings),
    [history, settings]
  );

  const flameInfo = useMemo(
    () => getFlameStageInfo(summary.loginStreak),
    [summary.loginStreak]
  );

  const todayProgressLabel = useMemo(() => {
    if (settings.mode === 'quota') {
      return `${summary.todayCompleted}/${settings.dailyTaskTarget} tasks`;
    }
    if (settings.mode === 'focus') {
      return `${summary.todayFocusMinutes}/${settings.dailyFocusTarget}m focus`;
    }
    if (settings.mode === 'category') {
      const activeCats = summary.categoryStreaks.filter((c) => c.todayDone).length;
      return `${activeCats}/5 categories`;
    }
    return summary.todayCompleted > 0
      ? `${summary.todayCompleted} ${summary.todayCompleted === 1 ? 'task' : 'tasks'} today`
      : 'Checked in';
  }, [settings, summary]);

  return (
    <section
      aria-label="Daily Streak Summary"
      className="mb-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl px-4 py-3"
    >
      {/* Slim Single-Row Summary */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`rounded-xl transition-all duration-300 shrink-0 ${
              highlightLevelUp
                ? 'ring-2 ring-amber-400 dark:ring-sky-400 ring-offset-2 dark:ring-offset-slate-900 scale-105'
                : ''
            }`}
          >
            <StreakFire streakDays={summary.loginStreak} />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                {flameInfo.stageName}
              </h2>
              <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                ·
              </span>
              <span className="font-mono tabular-nums text-xs font-medium text-slate-600 dark:text-slate-200">
                {flameInfo.progressLabel}
              </span>
            </div>

            {/* Compact 7-day kindling bar */}
            <div
              className="mt-1.5 flex items-center gap-1 max-w-xs"
              aria-label={`Kindling progress: ${Math.min(summary.loginStreak, 7)} of 7 days`}
            >
              {[1, 2, 3, 4, 5, 6, 7].map((dayStep) => {
                const lit = summary.loginStreak >= dayStep;
                const barColor = !lit
                  ? 'bg-slate-200 dark:bg-slate-800'
                  : summary.loginStreak >= 30
                  ? 'bg-sky-500 dark:bg-sky-400'
                  : summary.loginStreak >= 7
                  ? 'bg-orange-500 dark:bg-orange-400'
                  : 'bg-amber-500 dark:bg-amber-400';
                return (
                  <span
                    key={dayStep}
                    className={`h-1 flex-1 rounded-full transition-colors duration-300 ${barColor}`}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Streak Count, Today's Pace, Shield, & Details Link */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-4 shrink-0">
          <div className="flex items-baseline gap-1 font-mono tabular-nums">
            <span className="text-lg font-bold text-slate-900 dark:text-white">
              {summary.currentStreak}d
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-300">streak</span>
          </div>

          <div className="h-4 w-px bg-slate-200 dark:bg-slate-700" aria-hidden="true" />

          <div className="flex items-center gap-1 text-xs font-medium tabular-nums">
            {summary.todayQualified && (
              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            )}
            <span
              className={
                summary.todayQualified
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-slate-600 dark:text-slate-200'
              }
            >
              {todayProgressLabel}
            </span>
          </div>

          {summary.canFreezeYesterday ? (
            <button
              type="button"
              onClick={onFreezeYesterday}
              className="btn-3d-sm inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/60 dark:hover:bg-sky-900/70 text-sky-700 dark:text-white border border-sky-200 dark:border-sky-400 rounded-lg whitespace-nowrap"
              title="Use a streak shield to protect yesterday"
            >
              <Shield className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              <span>Protect ({settings.shieldsRemaining})</span>
            </button>
          ) : (
            <span
              className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-300 font-mono tabular-nums"
              title="Earn +1 Streak Shield for every 7 active days"
            >
              <Shield className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              <span>{settings.shieldsRemaining}</span>
            </span>
          )}

          {onOpenProgress && (
            <button
              type="button"
              onClick={onOpenProgress}
              className="btn-3d-sm inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-sky-700 dark:text-sky-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg whitespace-nowrap"
            >
              <span>Details</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Gentle Comeback Prompt only when returning from missed days */}
      {comeback && comeback.needsGentleResume && (
        <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <p className="text-xs text-slate-600 dark:text-slate-300">
            <strong className="font-semibold text-slate-900 dark:text-white">
              {comeback.headline}
            </strong>{' '}
            {comeback.message}
          </p>
          {onQuickComebackFocus && (
            <button
              type="button"
              onClick={onQuickComebackFocus}
              className="btn-3d-sky-sm self-start sm:self-auto px-3 py-1.5 text-xs font-semibold bg-sky-600 hover:bg-sky-700 text-white rounded-lg whitespace-nowrap shrink-0"
            >
              Start a Focus Session
            </button>
          )}
        </div>
      )}
    </section>
  );
};
