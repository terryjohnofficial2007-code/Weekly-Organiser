import React, { useMemo, useState } from 'react';
import {
  Award,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Flame,
  History,
  Layers,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { CATEGORIES, STREAK_MODES } from '../lib/constants';
import type { HeatmapCell, UnifiedProgressReport } from '../lib/progressEngine';
import type { ProgressState, StreakMode, StreakSettings } from '../types/planner';
import { StreakFire } from './StreakFire';

const STREAK_MODE_ICONS: Record<StreakMode, React.ReactNode> = {
  daily: <Flame className="w-3.5 h-3.5" />,
  quota: <Target className="w-3.5 h-3.5" />,
  focus: <Clock className="w-3.5 h-3.5" />,
  category: <Layers className="w-3.5 h-3.5" />,
};

interface ProgressViewProps {
  report: UnifiedProgressReport;
  progressState: ProgressState;
  streakSettings: StreakSettings;
  onUpdateStreakSettings: (next: Partial<StreakSettings>) => void;
  onFreezeYesterday: () => void;
  onStartFocus: () => void;
  onGoHome: () => void;
  onStartNewWeek: () => void;
}

function formatFocusDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const hrs = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`;
}

function formatShortDate(ts?: number): string {
  if (!ts) return '';
  return new Date(ts).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

const HEATMAP_CELL_CLASSES: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'bg-slate-100 dark:bg-slate-800/80 border-slate-200/70 dark:border-slate-700/70',
  1: 'bg-sky-200 dark:bg-sky-900/75 border-sky-300/70 dark:border-sky-700',
  2: 'bg-sky-400 dark:bg-sky-700 border-sky-500/60 dark:border-sky-500',
  3: 'bg-sky-600 dark:bg-sky-500 border-sky-700/40 dark:border-sky-400',
  4: 'bg-emerald-600 dark:bg-sky-400 border-emerald-700/40 dark:border-sky-300',
};

export const ProgressView: React.FC<ProgressViewProps> = ({
  report,
  progressState,
  streakSettings,
  onUpdateStreakSettings,
  onFreezeYesterday,
  onStartFocus,
  onGoHome,
  onStartNewWeek,
}) => {
  const [showRules, setShowRules] = useState(false);
  const todayCell = useMemo(() => {
    for (const col of report.heatmapColumns) {
      const found = col.cells.find((c) => c.isToday);
      if (found) return found;
    }
    return null;
  }, [report.heatmapColumns]);

  const [selectedCell, setSelectedCell] = useState<HeatmapCell | null>(todayCell);
  const activeCell = selectedCell || todayCell;

  const unlockedBadgeCount = report.badges.filter((b) => b.unlocked).length;

  const hallTimeline = useMemo(() => {
    const entries = [...progressState.hallEntries];
    return entries.sort((a, b) => b.achievedAt - a.achievedAt).slice(0, 20);
  }, [progressState.hallEntries]);

  return (
    <div className="space-y-6">
      {/* 1. Experience Level, Streak Fire & Comeback Continuity */}
      <section
        aria-label="Level and momentum summary"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl p-5"
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 pb-5 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-4 min-w-0">
            <StreakFire streakDays={report.streakSummary.loginStreak} />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Level {report.xp.level} · {report.xp.levelTitle}
                </h2>
                <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono tabular-nums text-xs font-semibold text-sky-700 dark:text-sky-300">
                  {report.xp.totalXp} XP
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-300 mt-1">
                {report.xp.nextLevelXp !== null
                  ? `${report.xp.nextLevelXp - report.xp.totalXp} XP to Level ${
                      report.xp.level + 1
                    } (${report.xp.nextLevelTitle}) · Earned from tasks, focus minutes, and check-ins`
                  : 'Highest level reached · Progress continues across every completed session'}
              </p>
              <div className="mt-2.5 h-2 w-full max-w-md rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-sky-600 dark:bg-sky-400 transition-all duration-300"
                  style={{ width: `${report.xp.progressPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Real KPI Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6 shrink-0">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-300">Active Streak</div>
              <div className="font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white mt-0.5">
                {report.streakSummary.currentStreak}d
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-300">Best Streak</div>
              <div className="font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white mt-0.5">
                {report.records.longestStreak}d
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-300">Active Days</div>
              <div className="font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white mt-0.5">
                {report.records.totalActiveDays}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-300">Badges</div>
              <div className="font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white mt-0.5">
                {unlockedBadgeCount}/{report.badges.length}
              </div>
            </div>
          </div>
        </div>

        {/* Comeback & Continuity Strip */}
        <div className="pt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                {report.comeback.headline}
              </h3>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
              {report.comeback.message}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onStartFocus}
              className="btn-3d-sky px-3.5 py-2 text-xs font-semibold bg-sky-600 hover:bg-sky-700 text-white rounded-lg whitespace-nowrap"
            >
              Open Focus
            </button>
            <button
              type="button"
              onClick={onGoHome}
              className="btn-3d px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-white bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-sky-400/60 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              Plan Tasks
            </button>
          </div>
        </div>
      </section>

      {/* 1b. Streak Mode, 14-Day Timeline & Rules (Moved out of Home to keep Home calm) */}
      <section
        aria-label="Streak modes and 14-day timeline"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl p-5"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Streak Mode & 14-Day Pace
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-300 mt-0.5">
              Choose how your daily streak qualifies and protect rest days or gaps.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div
              role="tablist"
              aria-label="Streak variations"
              className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950/80 dark:border dark:border-slate-800 rounded-lg"
            >
              {STREAK_MODES.map((mode) => {
                const active = streakSettings.mode === mode.id;
                return (
                  <button
                    key={mode.id}
                    role="tab"
                    aria-selected={active}
                    type="button"
                    onClick={() => onUpdateStreakSettings({ mode: mode.id })}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'btn-3d-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200 dark:border-sky-400/75'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {STREAK_MODE_ICONS[mode.id]}
                    <span>{mode.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShowRules((prev) => !prev)}
              aria-expanded={showRules}
              className={`btn-3d-sm inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 ${
                showRules
                  ? 'bg-sky-50 border-sky-200 text-sky-700 dark:bg-sky-950/60 dark:border-sky-400 dark:text-white'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 dark:hover:border-sky-400 text-slate-600 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Rules</span>
            </button>
          </div>
        </div>

        {streakSettings.mode === 'category' ? (
          <div className="pt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {report.streakSummary.categoryStreaks.map((cat) => {
              const meta = CATEGORIES[cat.key];
              return (
                <div
                  key={cat.key}
                  className="flex flex-col justify-between p-3 rounded-lg bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${meta.dotColor}`} />
                      <span className="text-xs font-semibold text-slate-800 dark:text-white truncate">
                        {cat.label}
                      </span>
                    </div>
                    {cat.todayDone && (
                      <Check
                        className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0"
                        aria-label="Completed today"
                      />
                    )}
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-mono tabular-nums text-lg font-bold text-slate-900 dark:text-white">
                      {cat.current}d
                    </span>
                    <span className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-300">
                      Best {cat.best}d
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="pt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0">
              {report.streakSummary.timeline.map((cell) => {
                let boxClass =
                  'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-300 border-transparent dark:border-slate-700/80';
                if (cell.qualified) {
                  boxClass =
                    'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950 border-emerald-700/20';
                } else if (cell.frozen) {
                  boxClass =
                    'bg-sky-600 text-white dark:bg-sky-400 dark:text-slate-950 border-sky-700/20';
                } else if (cell.protectedRest) {
                  boxClass =
                    'bg-slate-100/60 dark:bg-slate-800/50 text-slate-400 dark:text-slate-400 border-dashed border-slate-300 dark:border-slate-600';
                }
                const tooltip = `${cell.dateKey}: ${cell.completedCount} tasks, ${cell.focusMinutes}m focused${
                  cell.frozen ? ' (Shielded)' : cell.protectedRest ? ' (Weekend rest)' : ''
                }`;
                return (
                  <div
                    key={cell.dateKey}
                    title={tooltip}
                    className={`flex flex-col items-center justify-center w-8 h-11 rounded-md border text-[10px] font-mono tabular-nums shrink-0 transition-colors ${boxClass} ${
                      cell.isToday
                        ? 'ring-2 ring-sky-500 dark:ring-sky-400 ring-offset-1 dark:ring-offset-slate-900'
                        : ''
                    }`}
                  >
                    <span className="leading-none opacity-85">{cell.weekday}</span>
                    <span className="leading-none font-semibold mt-1">{cell.dayNum}</span>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {report.streakSummary.canFreezeYesterday ? (
                <button
                  type="button"
                  onClick={onFreezeYesterday}
                  className="btn-3d-sm inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/60 dark:hover:bg-sky-900/70 text-sky-700 dark:text-white border border-sky-200 dark:border-sky-400 rounded-lg whitespace-nowrap"
                >
                  <Shield className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  <span>Protect Yesterday ({streakSettings.shieldsRemaining})</span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-300 whitespace-nowrap font-mono tabular-nums">
                  <Shield className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  <span>
                    {streakSettings.shieldsRemaining}{' '}
                    {streakSettings.shieldsRemaining === 1 ? 'shield' : 'shields'}
                  </span>
                </span>
              )}
            </div>
          </div>
        )}

        {showRules && (
          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div>
              <label
                htmlFor="progress-daily-target"
                className="block font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Daily task quota
              </label>
              <select
                id="progress-daily-target"
                value={streakSettings.dailyTaskTarget}
                onChange={(e) => onUpdateStreakSettings({ dailyTaskTarget: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n} {n === 1 ? 'task' : 'tasks'} / day
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="progress-weekly-target"
                className="block font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Weekly task goal
              </label>
              <select
                id="progress-weekly-target"
                value={streakSettings.weeklyTaskTarget}
                onChange={(e) => onUpdateStreakSettings({ weeklyTaskTarget: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                {[5, 10, 15, 20, 25].map((n) => (
                  <option key={n} value={n}>
                    {n} tasks / week
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="progress-focus-target"
                className="block font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Daily focus time target
              </label>
              <select
                id="progress-focus-target"
                value={streakSettings.dailyFocusTarget}
                onChange={(e) => onUpdateStreakSettings({ dailyFocusTarget: Number(e.target.value) })}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                {[5, 15, 25, 45, 60].map((m) => (
                  <option key={m} value={m}>
                    {m} minutes / day
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-end">
              <label className="flex items-center gap-2.5 w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={streakSettings.protectWeekends}
                  onChange={(e) => onUpdateStreakSettings({ protectWeekends: e.target.checked })}
                  className="w-4 h-4 rounded text-sky-600 focus:ring-sky-500 border-slate-300 dark:border-slate-600"
                />
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  Protect weekends (Mon–Fri)
                </span>
              </label>
            </div>
          </div>
        )}
      </section>

      {/* 2. Streak Milestones (7, 30, 100 Days) & Weekly Retrospective */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Milestones */}
        <section
          aria-label="Streak milestones"
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl p-5 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-orange-500" />
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  7, 30 & 100-Day Milestones
                </h3>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-300 font-mono tabular-nums">
                {report.milestones.filter((m) => m.streakReached || m.activeDaysReached).length}/3
                unlocked
              </span>
            </div>

            <div className="space-y-4">
              {report.milestones.map((m) => {
                const reached = m.streakReached || m.activeDaysReached;
                const bestRatio = Math.max(m.currentStreakProgress, m.activeDaysProgress);
                const pct = Math.min(100, Math.round((bestRatio / m.days) * 100));
                return (
                  <div
                    key={m.days}
                    className="pb-4 last:pb-0 border-b last:border-b-0 border-slate-100 dark:border-slate-800"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-slate-900 dark:text-white">
                            {m.title}
                          </span>
                          {reached && (
                            <CheckCircle2
                              className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0"
                              aria-label="Milestone reached"
                            />
                          )}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-300 mt-0.5">
                          {m.summary}
                        </p>
                      </div>
                      <div className="text-right font-mono tabular-nums shrink-0">
                        <div className="text-xs font-semibold text-slate-900 dark:text-white">
                          {bestRatio}/{m.days}d
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-300">{pct}%</div>
                      </div>
                    </div>
                    <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          reached
                            ? 'bg-emerald-600 dark:bg-emerald-400'
                            : 'bg-sky-600 dark:bg-sky-400'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Weekly Retrospective */}
        <section
          aria-label="Weekly retrospective"
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl p-5 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Weekly Retrospective
                </h3>
              </div>
              <span className="font-mono tabular-nums text-xs text-slate-500 dark:text-slate-300">
                {report.weeklyRetro.weekKey}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-5">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-300">Tasks Completed</div>
                <div className="font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
                  {report.weeklyRetro.tasksCompleted}
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-500 dark:text-slate-300">Carried Forward</div>
                <div className="font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white mt-0.5">
                  {report.weeklyRetro.carriedForward}
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-500 dark:text-slate-300">Completion Rate</div>
                <div className="font-mono tabular-nums text-2xl font-bold text-sky-700 dark:text-sky-300 mt-0.5">
                  {report.weeklyRetro.completionRate}%
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-500 dark:text-slate-300">Most Productive Day</div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white mt-1 truncate">
                  {report.weeklyRetro.mostProductiveDay}
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-500 dark:text-slate-300">Total Focus Time</div>
                <div className="font-mono tabular-nums text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  {formatFocusDuration(report.weeklyRetro.totalFocusMinutes)}
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-500 dark:text-slate-300">Active Days</div>
                <div className="font-mono tabular-nums text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  {report.weeklyRetro.activeDaysThisWeek}/7
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-slate-500 dark:text-slate-300">
              {progressState.weeklySnapshots.length > 0
                ? `${progressState.weeklySnapshots.length} past ${
                    progressState.weeklySnapshots.length === 1 ? 'week' : 'weeks'
                  } archived`
                : 'Starting a new week saves this summary to history'}
            </span>
            <button
              type="button"
              onClick={onStartNewWeek}
              className="btn-3d-sm inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-white bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-sky-400/60 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Wrap Up & New Week</span>
            </button>
          </div>
        </section>
      </div>

      {/* 3. GitHub-Style Activity Calendar Heatmap */}
      <section
        aria-label="Activity calendar heatmap"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl p-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Activity Calendar
            </h3>
          </div>
          <div className="text-xs text-slate-600 dark:text-slate-200 font-mono tabular-nums">
            {activeCell
              ? `${activeCell.label} · ${activeCell.completedCount} ${
                  activeCell.completedCount === 1 ? 'task' : 'tasks'
                } · ${activeCell.focusMinutes}m focus${
                  activeCell.frozen ? ' · Shielded' : activeCell.visited ? ' · Checked in' : ''
                }`
              : 'Select any day to inspect activity'}
          </div>
        </div>

        <div className="overflow-x-auto pb-2">
          <div className="inline-block min-w-full">
            {/* Month Labels */}
            <div className="flex items-center gap-1.5 pl-8 mb-1.5">
              {report.heatmapColumns.map((col) => (
                <div
                  key={col.weekStartKey}
                  className="w-4 text-[10px] font-medium text-slate-500 dark:text-slate-300 shrink-0"
                >
                  {col.monthLabel || ''}
                </div>
              ))}
            </div>

            <div className="flex items-start gap-2">
              {/* Weekday Labels */}
              <div className="flex flex-col gap-1.5 pt-0.5 text-[10px] text-slate-400 dark:text-slate-400 w-6 shrink-0">
                <span className="h-4 leading-4">Mon</span>
                <span className="h-4 leading-4" aria-hidden="true" />
                <span className="h-4 leading-4">Wed</span>
                <span className="h-4 leading-4" aria-hidden="true" />
                <span className="h-4 leading-4">Fri</span>
                <span className="h-4 leading-4" aria-hidden="true" />
                <span className="h-4 leading-4">Sun</span>
              </div>

              {/* 20-Week Grid */}
              <div className="flex items-start gap-1.5">
                {report.heatmapColumns.map((col) => (
                  <div key={col.weekStartKey} className="flex flex-col gap-1.5 shrink-0">
                    {col.cells.map((cell) => {
                      const isSelected = activeCell?.dateKey === cell.dateKey;
                      return (
                        <button
                          key={cell.dateKey}
                          type="button"
                          onClick={() => setSelectedCell(cell)}
                          onMouseEnter={() => setSelectedCell(cell)}
                          disabled={cell.isFuture}
                          aria-label={`${cell.label}: ${cell.completedCount} tasks, ${cell.focusMinutes} minutes focus`}
                          className={`w-4 h-4 rounded-[3px] border transition-transform ${
                            cell.isFuture
                              ? 'opacity-25 bg-slate-100 dark:bg-slate-800 border-transparent cursor-default'
                              : HEATMAP_CELL_CLASSES[cell.level]
                          } ${
                            cell.isToday
                              ? 'ring-2 ring-sky-500 dark:ring-sky-400 ring-offset-1 dark:ring-offset-slate-900'
                              : isSelected
                              ? 'ring-1 ring-slate-900 dark:ring-white'
                              : ''
                          }`}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-300">
          <span>20-week record from your centralized task and focus log</span>
          <div className="flex items-center gap-1.5 shrink-0">
            <span>Less</span>
            {([0, 1, 2, 3, 4] as const).map((lvl) => (
              <span
                key={lvl}
                className={`w-3 h-3 rounded-[2px] border ${HEATMAP_CELL_CLASSES[lvl]}`}
                aria-hidden="true"
              />
            ))}
            <span>More</span>
          </div>
        </div>
      </section>

      {/* 4. Achievement Badges */}
      <section
        aria-label="Achievement badges"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl p-5"
      >
        <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-500" />
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Achievement Badges
            </h3>
          </div>
          <span className="font-mono tabular-nums text-xs text-slate-500 dark:text-slate-300">
            {unlockedBadgeCount} of {report.badges.length} earned
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-5">
          {report.badges.map((badge) => {
            const pct = Math.min(
              100,
              Math.round((badge.progressCurrent / Math.max(1, badge.progressTarget)) * 100)
            );
            return (
              <div
                key={badge.id}
                className={`pb-4 border-b border-slate-100 dark:border-slate-800 ${
                  badge.unlocked ? '' : 'opacity-80'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-sm font-semibold ${
                          badge.unlocked
                            ? 'text-slate-900 dark:text-white'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {badge.title}
                      </span>
                      {badge.unlocked && (
                        <CheckCircle2
                          className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0"
                          aria-label="Unlocked"
                        />
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-300 mt-0.5">
                      {badge.description}
                    </p>
                  </div>
                  <span className="font-mono tabular-nums text-[11px] font-semibold text-slate-600 dark:text-slate-200 shrink-0">
                    {badge.progressCurrent}/{badge.progressTarget}
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      badge.unlocked
                        ? 'bg-emerald-600 dark:bg-emerald-400'
                        : 'bg-sky-600 dark:bg-sky-400'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                {badge.unlocked && badge.unlockedAt && (
                  <p className="text-[11px] text-slate-400 dark:text-slate-400 mt-1.5">
                    Earned {formatShortDate(badge.unlockedAt)}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. Hall of Progress (Personal Records + Milestone & Archive History) */}
      <section
        aria-label="Hall of Progress"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl p-5"
      >
        <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Hall of Progress
            </h3>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-300">
            Personal records and milestone history
          </span>
        </div>

        {/* Personal Records Row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-300">Total Tasks</div>
            <div className="font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white mt-0.5">
              {report.records.totalTasksCompleted}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-300">Total Focus</div>
            <div className="font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white mt-0.5">
              {formatFocusDuration(report.records.totalFocusMinutes)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-300">Focus Sessions</div>
            <div className="font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white mt-0.5">
              {report.records.totalFocusSessions}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-300">Best Day (Tasks)</div>
            <div className="font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white mt-0.5">
              {report.records.bestSingleDayTasks}
            </div>
            {report.records.bestSingleDayTasksDate && (
              <div className="text-[11px] text-slate-400 dark:text-slate-400 font-mono">
                {report.records.bestSingleDayTasksDate}
              </div>
            )}
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-300">Best Day (Focus)</div>
            <div className="font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white mt-0.5">
              {formatFocusDuration(report.records.bestSingleDayFocus)}
            </div>
            {report.records.bestSingleDayFocusDate && (
              <div className="text-[11px] text-slate-400 dark:text-slate-400 font-mono">
                {report.records.bestSingleDayFocusDate}
              </div>
            )}
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-300">Comebacks</div>
            <div className="font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white mt-0.5">
              {report.records.comebacksCount}
            </div>
          </div>
        </div>

        {/* Two-column Timeline: Milestones/Badges Earned + Past Weekly Retrospectives */}
        <div className="pt-5 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <History className="w-3.5 h-3.5 text-slate-500 dark:text-slate-300" />
              <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Milestones & Achievements Log
              </h4>
            </div>
            {hallTimeline.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-300 py-4">
                Complete your first task, focus session, or challenge to record your first Hall of
                Progress milestone.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {hallTimeline.map((entry) => (
                  <li key={entry.id} className="py-2.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white">
                        {entry.title}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-300 mt-0.5">
                        {entry.detail}
                      </p>
                    </div>
                    <span className="font-mono tabular-nums text-[11px] text-slate-400 dark:text-slate-400 shrink-0">
                      {formatShortDate(entry.achievedAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <div className="flex items-center gap-2 mb-3">
              <Clock className="w-3.5 h-3.5 text-slate-500 dark:text-slate-300" />
              <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Past Weekly Retrospectives
              </h4>
            </div>
            {progressState.weeklySnapshots.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-300 py-4">
                When you wrap up a week with &ldquo;New Week&rdquo;, its summary is archived here so
                you can track long-term growth.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {[...progressState.weeklySnapshots]
                  .sort((a, b) => b.recordedAt - a.recordedAt)
                  .slice(0, 8)
                  .map((snap) => (
                    <li
                      key={`${snap.weekKey}-${snap.recordedAt}`}
                      className="py-2.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-mono font-semibold text-slate-900 dark:text-white">
                          {snap.weekKey}
                        </span>
                        <span className="text-slate-400 mx-1.5" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-slate-600 dark:text-slate-300">
                          {snap.tasksCompleted} done, {snap.carriedForward} carried forward
                        </span>
                      </div>
                      <div className="font-mono tabular-nums text-slate-700 dark:text-sky-300 shrink-0">
                        {snap.completionRate}% · {formatFocusDuration(snap.totalFocusMinutes)}
                      </div>
                    </li>
                  ))}
              </ul>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
