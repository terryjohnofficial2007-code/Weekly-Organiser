import React, { useState } from 'react';
import { ArrowRight, CalendarPlus, Plus } from 'lucide-react';
import { DAYS } from '../lib/constants';
import {
  calculateDurationSeconds,
  formatDurationBadge,
  getTodayDayName,
  sortActivitiesByTime,
} from '../lib/utils';
import type { Activity, DayName, TimerEntry, ViewMode } from '../types/planner';
import { ActivityCard } from './ActivityCard';

interface PlannerBoardProps {
  activities: Activity[];
  timers: Record<string, TimerEntry>;
  viewMode: ViewMode;
  onToggleComplete: (id: string) => void;
  onEdit: (activity: Activity) => void;
  onDuplicate: (activity: Activity) => void;
  onDelete: (activity: Activity) => void;
  onOpenAddForDay: (day: DayName) => void;
  onQuickAdd: (day: DayName, title: string) => void;
  onMoveToDay: (activityId: string, targetDay: DayName) => void;
  onRolloverUnfinished?: (fromDay: DayName, toDay: DayName) => void;
  onToggleSubtask?: (activityId: string, subtaskId: string) => void;
  onStartTimer: (id: string) => void;
  onPauseTimer: (id: string) => void;
  onResetTimer: (id: string) => void;
  onStopAlarm: (id: string) => void;
  onExtendTimer: (id: string, extraMinutes: number) => void;
  onStartBreak?: (id: string, breakMinutes: number) => void;
  onFocusTask?: (id: string) => void;
}

export const PlannerBoard: React.FC<PlannerBoardProps> = ({
  activities,
  timers,
  viewMode,
  onToggleComplete,
  onEdit,
  onDuplicate,
  onDelete,
  onOpenAddForDay,
  onQuickAdd,
  onMoveToDay,
  onRolloverUnfinished,
  onToggleSubtask,
  onStartTimer,
  onPauseTimer,
  onResetTimer,
  onStopAlarm,
  onExtendTimer,
  onStartBreak,
  onFocusTask,
}) => {
  const todayName = getTodayDayName();
  const yesterdayIndex = (DAYS.indexOf(todayName) + 6) % 7;
  const yesterdayName = DAYS[yesterdayIndex];
  const [dragOverDay, setDragOverDay] = useState<DayName | null>(null);
  const [quickDrafts, setQuickDrafts] = useState<Partial<Record<DayName, string>>>({});

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, activityId: string) => {
    e.dataTransfer.setData('text/plain', activityId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>, day: DayName) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverDay !== day) {
      setDragOverDay(day);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>, targetDay: DayName) => {
    e.preventDefault();
    setDragOverDay(null);
    const activityId = e.dataTransfer.getData('text/plain');
    if (activityId) {
      onMoveToDay(activityId, targetDay);
    }
  };

  const submitQuickAdd = (day: DayName) => {
    const val = (quickDrafts[day] || '').trim();
    if (!val) return;
    onQuickAdd(day, val);
    setQuickDrafts((prev) => ({ ...prev, [day]: '' }));
  };

  const renderCard = (act: Activity) => (
    <ActivityCard
      key={act.id}
      activity={act}
      timer={timers[act.id]}
      onToggleComplete={onToggleComplete}
      onEdit={onEdit}
      onDuplicate={onDuplicate}
      onDelete={onDelete}
      onStartTimer={onStartTimer}
      onPauseTimer={onPauseTimer}
      onResetTimer={onResetTimer}
      onStopAlarm={onStopAlarm}
      onExtendTimer={onExtendTimer}
      onStartBreak={onStartBreak}
      onFocusTask={onFocusTask}
      onMoveToDay={onMoveToDay}
      onToggleSubtask={onToggleSubtask}
      onDragStart={handleDragStart}
    />
  );

  /* TODAY FOCUS VIEW */
  if (viewMode === 'today') {
    const todayTasks = sortActivitiesByTime(activities.filter((a) => a.day === todayName));
    const yesterdayUnfinished = activities.filter(
      (a) => a.day === yesterdayName && !a.completed
    );
    const activeTimersElsewhere = activities.filter(
      (a) => a.day !== todayName && (timers[a.id]?.running || timers[a.id]?.alarmActive)
    );

    const plannedSeconds = todayTasks.reduce(
      (sum, t) => sum + calculateDurationSeconds(t.startTime, t.endTime, t.durationMinutes),
      0
    );
    const completedSeconds = todayTasks
      .filter((t) => t.completed)
      .reduce(
        (sum, t) => sum + calculateDurationSeconds(t.startTime, t.endTime, t.durationMinutes),
        0
      );
    const budgetPct =
      plannedSeconds > 0 ? Math.min(100, Math.round((completedSeconds / plannedSeconds) * 100)) : 0;

    return (
      <div className="max-w-3xl mx-auto space-y-5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-sky-400/70 dark:ring-1 dark:ring-sky-400/25 rounded-xl p-5">
          <div className="flex items-center justify-between gap-4 pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                {todayName} · Today&apos;s Focus
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-300 mt-0.5 font-mono tabular-nums">
                {todayTasks.filter((t) => t.completed).length}/{todayTasks.length} completed
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {yesterdayUnfinished.length > 0 && onRolloverUnfinished && (
                <button
                  type="button"
                  onClick={() => onRolloverUnfinished(yesterdayName, todayName)}
                  className="btn-3d-sm inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-white bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-sky-400/60 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  <ArrowRight className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  <span>
                    Move {yesterdayName.slice(0, 3)}&apos;s unfinished ({yesterdayUnfinished.length})
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onOpenAddForDay(todayName)}
                className="btn-3d-sky-sm inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-sky-600 hover:bg-sky-700 text-white rounded-lg"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add for {todayName}</span>
              </button>
            </div>
          </div>

          {/* Daily Time Budget Bar */}
          {todayTasks.length > 0 && (
            <div className="mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-slate-600 dark:text-slate-300">Daily time budget</span>
                <span className="font-mono tabular-nums font-medium text-slate-800 dark:text-white">
                  {formatDurationBadge(plannedSeconds)} planned ·{' '}
                  {formatDurationBadge(completedSeconds)} completed
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-sky-600 dark:bg-sky-400 transition-all duration-300"
                  style={{ width: `${budgetPct}%` }}
                />
              </div>
            </div>
          )}

          {/* Inline quick add for Today */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitQuickAdd(todayName);
            }}
            className="flex items-center gap-2 mb-4"
          >
            <input
              type="text"
              value={quickDrafts[todayName] || ''}
              onChange={(e) => setQuickDrafts((p) => ({ ...p, [todayName]: e.target.value }))}
              placeholder='Try "Gym 45m" or "Study 18:00" and press Enter...'
              className="flex-1 px-3 py-2 text-xs sm:text-sm rounded-lg border border-slate-200 dark:border-slate-700 dark:focus:border-sky-400 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 dark:focus:ring-sky-400"
            />
            <button
              type="submit"
              className="btn-3d-dark px-3.5 py-2 text-xs font-semibold bg-slate-900 dark:bg-white text-white dark:text-slate-950 rounded-lg whitespace-nowrap"
            >
              Quick Add
            </button>
          </form>

          {todayTasks.length === 0 ? (
            <div className="py-10 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-lg">
              <CalendarPlus className="w-6 h-6 mx-auto text-slate-400 dark:text-slate-300 mb-2" />
              <p className="text-sm font-medium text-slate-700 dark:text-white">
                Nothing scheduled for {todayName} yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-300 mt-1">
                Type above to quick-add a task or switch to Grid to plan the full week.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">{todayTasks.map(renderCard)}</div>
          )}
        </div>

        {activeTimersElsewhere.length > 0 && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-sky-400/60 rounded-xl p-5">
            <h4 className="text-xs font-semibold text-slate-600 dark:text-white mb-3">
              Active Timers From Other Days
            </h4>
            <div className="space-y-2.5">{activeTimersElsewhere.map(renderCard)}</div>
          </div>
        )}
      </div>
    );
  }

  /* LIST VIEW */
  if (viewMode === 'list') {
    const daysWithTasks = DAYS.filter((day) => activities.some((a) => a.day === day));

    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl p-4 sm:p-5 max-w-4xl mx-auto">
        {daysWithTasks.length === 0 ? (
          <div className="py-12 text-center">
            <CalendarPlus className="w-7 h-7 mx-auto text-slate-400 dark:text-slate-300 mb-2" />
            <p className="text-sm font-medium text-slate-700 dark:text-white">
              No matching tasks found
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-300 mt-1 mb-4">
              Try clearing your search filter or add a new task to get started.
            </p>
            <button
              type="button"
              onClick={() => onOpenAddForDay(todayName)}
              className="btn-3d-sky inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-sky-600 hover:bg-sky-700 text-white rounded-lg"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Task</span>
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {daysWithTasks.map((day) => {
              const dayActivities = sortActivitiesByTime(activities.filter((a) => a.day === day));
              const isToday = day === todayName;
              return (
                <div key={day}>
                  <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                        {day}
                      </h3>
                      {isToday && (
                        <span className="text-xs font-semibold text-sky-600 dark:text-sky-400">
                          Today
                        </span>
                      )}
                    </div>
                    <span className="font-mono tabular-nums text-xs text-slate-500 dark:text-slate-300">
                      {dayActivities.filter((a) => a.completed).length}/{dayActivities.length}
                    </span>
                  </div>
                  <div className="space-y-2">{dayActivities.map(renderCard)}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  /* 7-DAY GRID VIEW */
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-3.5 items-start">
      {DAYS.map((day) => {
        const dayActivities = sortActivitiesByTime(activities.filter((a) => a.day === day));
        const isToday = day === todayName;
        const isDragOver = dragOverDay === day;

        return (
          <div
            key={day}
            onDragOver={(e) => handleDragOver(e, day)}
            onDragLeave={() => {
              if (dragOverDay === day) setDragOverDay(null);
            }}
            onDrop={(e) => handleDrop(e, day)}
            className={`rounded-xl border p-3 flex flex-col min-h-[340px] transition-colors ${
              isDragOver
                ? 'bg-sky-50/70 dark:bg-sky-950/45 border-sky-400 dark:border-sky-400 dark:ring-2 dark:ring-sky-400/40'
                : isToday
                ? 'bg-white dark:bg-slate-900 border-sky-400 dark:border-sky-400 dark:ring-1 dark:ring-sky-400/35'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700/80'
            }`}
          >
            {/* Column Header */}
            <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="font-display text-xs font-semibold text-slate-900 dark:text-white truncate">
                  {day}
                </span>
                {isToday && (
                  <span className="text-[11px] font-semibold text-sky-600 dark:text-sky-300">
                    · Today
                  </span>
                )}
              </div>
              <span className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-300 shrink-0">
                {dayActivities.length}
              </span>
            </div>

            {/* Cards Stack */}
            <div className="flex-1 space-y-2.5">
              {dayActivities.length === 0 ? (
                <div className="h-28 flex flex-col items-center justify-center text-slate-400 dark:text-slate-300 border border-dashed border-slate-200 dark:border-slate-700 rounded-lg px-2 text-center">
                  <CalendarPlus className="w-4 h-4 mb-1 opacity-80" />
                  <span className="text-[11px]">Drop task or add below</span>
                </div>
              ) : (
                dayActivities.map(renderCard)
              )}
            </div>

            {/* Inline Quick Add + Full Modal Trigger */}
            <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitQuickAdd(day);
                }}
              >
                <input
                  type="text"
                  value={quickDrafts[day] || ''}
                  onChange={(e) => setQuickDrafts((p) => ({ ...p, [day]: e.target.value }))}
                  placeholder="+ Quick add & Enter"
                  aria-label={`Quick add task for ${day}`}
                  className="w-full px-2.5 py-1.5 text-xs rounded-md bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 dark:focus:border-sky-400 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 dark:focus:ring-sky-400"
                />
              </form>
              <button
                type="button"
                onClick={() => onOpenAddForDay(day)}
                className="btn-3d-sm w-full py-1.5 text-xs font-medium text-slate-700 dark:text-slate-100 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:text-sky-600 dark:hover:text-sky-300 rounded-md flex items-center justify-center gap-1"
              >
                <Plus className="w-3 h-3" />
                <span>Add with timer</span>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
};
