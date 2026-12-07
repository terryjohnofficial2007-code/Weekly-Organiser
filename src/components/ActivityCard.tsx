import React from 'react';
import {
  BellOff,
  Check,
  Coffee,
  Copy,
  Crosshair,
  GripVertical,
  Pause,
  Pencil,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  Timer,
  Trash2,
} from 'lucide-react';
import { CATEGORIES, DAYS } from '../lib/constants';
import {
  calculateDurationSeconds,
  formatDurationBadge,
  formatTimeSeconds,
} from '../lib/utils';
import type { Activity, DayName, TimerEntry } from '../types/planner';

interface ActivityCardProps {
  activity: Activity;
  timer?: TimerEntry;
  onToggleComplete: (id: string) => void;
  onEdit: (activity: Activity) => void;
  onDuplicate: (activity: Activity) => void;
  onDelete: (activity: Activity) => void;
  onStartTimer: (id: string) => void;
  onPauseTimer: (id: string) => void;
  onResetTimer: (id: string) => void;
  onStopAlarm: (id: string) => void;
  onExtendTimer: (id: string, extraMinutes: number) => void;
  onStartBreak?: (id: string, breakMinutes: number) => void;
  onFocusTask?: (id: string) => void;
  onMoveToDay?: (id: string, targetDay: DayName) => void;
  onToggleSubtask?: (activityId: string, subtaskId: string) => void;
  onDragStart: (e: React.DragEvent<HTMLDivElement>, activityId: string) => void;
}

export const ActivityCard: React.FC<ActivityCardProps> = ({
  activity,
  timer,
  onToggleComplete,
  onEdit,
  onDuplicate,
  onDelete,
  onStartTimer,
  onPauseTimer,
  onResetTimer,
  onStopAlarm,
  onExtendTimer,
  onStartBreak,
  onFocusTask,
  onMoveToDay,
  onToggleSubtask,
  onDragStart,
}) => {
  const cat = CATEGORIES[activity.category] || CATEGORIES.General;
  const targetSec = calculateDurationSeconds(
    activity.startTime,
    activity.endTime,
    activity.durationMinutes
  );

  const remainingSeconds = timer ? timer.remainingSeconds : targetSec;
  const isRunning = timer?.running ?? false;
  const isAlarming = timer?.alarmActive ?? false;

  const timeRange =
    activity.startTime || activity.endTime
      ? `${activity.startTime || ''}${activity.endTime ? `–${activity.endTime}` : ''}`
      : null;

  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, activity.id)}
      className={`group relative rounded-lg border p-3 transition-colors duration-150 ${
        cat.cardTone
      } ${
        isAlarming
          ? 'timer-alarm'
          : isRunning
          ? 'timer-running ring-2 ring-sky-500 dark:ring-sky-400 dark:border-sky-400'
          : ''
      } ${activity.completed ? 'opacity-65' : ''}`}
    >
      <div className="flex items-start gap-2">
        <input
          type="checkbox"
          checked={activity.completed}
          onChange={() => onToggleComplete(activity.id)}
          aria-label={`Mark "${activity.title}" as ${activity.completed ? 'incomplete' : 'complete'}`}
          className="mt-0.5 w-4 h-4 rounded border-slate-300 dark:border-slate-500 text-sky-600 focus:ring-sky-400 cursor-pointer shrink-0"
        />

        <div className="flex-1 min-w-0">
          {/* Title + Touch-friendly Action Icons */}
          <div className="flex items-start justify-between gap-1.5">
            <h4
              className={`text-xs sm:text-[13px] font-semibold leading-snug break-words ${
                activity.completed
                  ? 'line-through text-slate-500 dark:text-slate-400'
                  : 'text-slate-900 dark:text-white'
              }`}
            >
              {activity.title}
            </h4>

            <div className="flex items-center gap-0.5 shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
              <span
                className="hidden sm:inline-flex p-1 text-slate-400 cursor-grab active:cursor-grabbing"
                title="Drag to move to another day"
                aria-hidden="true"
              >
                <GripVertical className="w-3 h-3" />
              </span>
              {onFocusTask && (
                <button
                  type="button"
                  onClick={() => onFocusTask(activity.id)}
                  className="p-1 rounded text-slate-500 hover:text-sky-600 dark:text-slate-400 dark:hover:text-sky-300 transition-colors"
                  title="Open in Focus Pomodoro"
                  aria-label={`Focus on ${activity.title}`}
                >
                  <Crosshair className="w-3 h-3" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onEdit(activity)}
                className="p-1 rounded text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors"
                title="Edit task"
                aria-label={`Edit ${activity.title}`}
              >
                <Pencil className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => onDuplicate(activity)}
                className="p-1 rounded text-slate-500 hover:text-sky-600 dark:text-slate-400 dark:hover:text-sky-400 transition-colors"
                title="Duplicate task"
                aria-label={`Duplicate ${activity.title}`}
              >
                <Copy className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(activity)}
                className="p-1 rounded text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 transition-colors"
                title="Delete task"
                aria-label={`Delete ${activity.title}`}
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Unboxed Metadata Line */}
          <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-slate-600 dark:text-slate-300">
            <span className={`font-medium ${cat.badgeTone}`}>{cat.shortLabel}</span>
            {timeRange && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{timeRange}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{formatDurationBadge(targetSec)}</span>
            {activity.recurring && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-0.5 text-slate-600 dark:text-slate-200">
                  <Repeat className="w-2.5 h-2.5" />
                  <span>Weekly</span>
                </span>
              </>
            )}
          </div>

          {activity.notes && (
            <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300 line-clamp-2">
              {activity.notes}
            </p>
          )}

          {/* Lightweight Interactive Sub-steps Checklist */}
          {activity.subtasks && activity.subtasks.length > 0 && (
            <div className="mt-2 space-y-1">
              <div className="text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-300">
                {activity.subtasks.filter((s) => s.done).length}/{activity.subtasks.length} steps
              </div>
              <div className="space-y-1">
                {activity.subtasks.map((step) => (
                  <label
                    key={step.id}
                    className="flex items-center gap-1.5 text-[11px] cursor-pointer select-none"
                  >
                    <input
                      type="checkbox"
                      checked={step.done}
                      onChange={() => onToggleSubtask?.(activity.id, step.id)}
                      className="w-3 h-3 rounded text-sky-600 border-slate-300 dark:border-slate-600 shrink-0"
                    />
                    <span
                      className={`truncate ${
                        step.done
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {step.text}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Touch-Friendly Quick Move Day Selector (always shown on mobile, hover/focus on desktop) */}
          {onMoveToDay && (
            <div className="mt-1.5 flex sm:hidden sm:group-hover:flex sm:focus-within:flex items-center justify-between gap-2">
              <label className="inline-flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-300">
                <span>Move:</span>
                <select
                  value={activity.day}
                  aria-label={`Move "${activity.title}" to another day`}
                  onChange={(e) => onMoveToDay(activity.id, e.target.value as DayName)}
                  className="bg-transparent border border-slate-200 dark:border-slate-700 rounded px-1.5 py-0.5 text-[10px] font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-sky-500"
                >
                  {DAYS.map((d) => (
                    <option key={d} value={d} className="bg-white dark:bg-slate-900">
                      {d.slice(0, 3)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}

          {/* Countdown Timer Row */}
          <div className="mt-2 pt-2 border-t border-slate-200/70 dark:border-slate-700/80 flex items-center justify-between gap-1.5 flex-wrap">
            <div
              className={`inline-flex items-center gap-1.5 font-mono tabular-nums text-xs font-semibold ${
                isAlarming
                  ? 'text-red-600 dark:text-red-400'
                  : isRunning
                  ? 'text-sky-700 dark:text-sky-300'
                  : 'text-slate-700 dark:text-white'
              }`}
            >
              <Timer className="w-3.5 h-3.5 shrink-0" />
              <span>{formatTimeSeconds(remainingSeconds)}</span>
            </div>

            <div className="flex items-center gap-1 flex-wrap">
              {isAlarming ? (
                <>
                  <button
                    type="button"
                    onClick={() => onStopAlarm(activity.id)}
                    className="btn-3d-red-sm inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold bg-red-600 hover:bg-red-700 text-white rounded"
                  >
                    <BellOff className="w-3 h-3" />
                    <span>Stop</span>
                  </button>
                  {onStartBreak && (
                    <button
                      type="button"
                      onClick={() => onStartBreak(activity.id, 5)}
                      className="btn-3d-emerald-sm inline-flex items-center gap-1 px-1.5 py-1 text-[11px] font-medium bg-emerald-600 hover:bg-emerald-700 text-white rounded"
                      title="Start a 5-minute Pomodoro break"
                    >
                      <Coffee className="w-3 h-3" />
                      <span>5m Break</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onExtendTimer(activity.id, 5)}
                    className="btn-3d-sm inline-flex items-center gap-0.5 px-1.5 py-1 text-[11px] font-medium bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 border border-slate-300/70 dark:border-slate-600 text-slate-800 dark:text-slate-100 rounded"
                    title="Add 5 more minutes"
                  >
                    <Plus className="w-3 h-3" />
                    <span>5m</span>
                  </button>
                  {!activity.completed && (
                    <button
                      type="button"
                      onClick={() => onToggleComplete(activity.id)}
                      className="btn-3d-sky-sm p-1 text-[11px] bg-sky-600 hover:bg-sky-700 text-white rounded"
                      title="Complete task"
                      aria-label="Complete task"
                    >
                      <Check className="w-3 h-3" />
                    </button>
                  )}
                </>
              ) : isRunning ? (
                <button
                  type="button"
                  onClick={() => onPauseTimer(activity.id)}
                  className="btn-3d-amber-sm p-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded"
                  title="Pause timer"
                  aria-label="Pause timer"
                >
                  <Pause className="w-3 h-3" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onStartTimer(activity.id)}
                  className="btn-3d-emerald-sm p-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded"
                  title="Start countdown"
                  aria-label="Start countdown"
                >
                  <Play className="w-3 h-3" />
                </button>
              )}

              <button
                type="button"
                onClick={() => onResetTimer(activity.id)}
                className="btn-3d-sm p-1.5 bg-slate-200/80 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-300/70 dark:border-slate-700 text-slate-600 dark:text-slate-300 rounded"
                title="Reset timer"
                aria-label="Reset timer"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
