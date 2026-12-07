import React, { useEffect, useMemo, useState } from 'react';
import {
  BellOff,
  Check,
  Clock,
  Coffee,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Target,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  setAmbientVolume,
  startAmbientSound,
  stopAmbientSound,
  unlockAudioOnUserGesture,
  type AmbientSoundType,
} from '../lib/audio';
import { CATEGORIES } from '../lib/constants';
import { formatTimeSeconds, getTodayDateKey, sortActivitiesByTime } from '../lib/utils';
import type {
  Activity,
  FocusPhase,
  FocusSessionRecord,
  PomodoroPreset,
  PomodoroState,
} from '../types/planner';

interface FocusViewProps {
  pomodoro: PomodoroState;
  activities: Activity[];
  focusSessions: FocusSessionRecord[];
  todayFocusMinutes: number;
  onSelectPreset: (preset: PomodoroPreset) => void;
  onUpdateCustomDurations: (focusMinutes: number, breakMinutes: number) => void;
  onSelectPhase: (phase: FocusPhase) => void;
  onLinkTask: (taskId: string | null) => void;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
  onSkipPhase: () => void;
  onStopAlarm: () => void;
  onCompleteEarly: () => void;
  onToggleTaskComplete: (taskId: string) => void;
  onToggleSubtask?: (activityId: string, subtaskId: string) => void;
}

const AMBIENT_OPTIONS: Array<{ id: AmbientSoundType; label: string }> = [
  { id: 'off', label: 'Off' },
  { id: 'rain', label: 'Soft Rain' },
  { id: 'brown', label: 'Brown Noise' },
  { id: 'lofi', label: 'Lo-Fi Tone' },
];

export const FocusView: React.FC<FocusViewProps> = ({
  pomodoro,
  activities,
  focusSessions,
  todayFocusMinutes,
  onSelectPreset,
  onUpdateCustomDurations,
  onSelectPhase,
  onLinkTask,
  onStart,
  onPause,
  onReset,
  onSkipPhase,
  onStopAlarm,
  onCompleteEarly,
  onToggleTaskComplete,
  onToggleSubtask,
}) => {
  const todayKey = getTodayDateKey();
  const [distractionFree, setDistractionFree] = useState(false);
  const [ambientMode, setAmbientMode] = useState<AmbientSoundType>('off');
  const [ambientVol, setAmbientVol] = useState(0.22);

  useEffect(() => {
    if (!distractionFree) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDistractionFree(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [distractionFree]);

  // Stop ambient sound when Focus view unmounts
  useEffect(() => {
    return () => {
      stopAmbientSound();
    };
  }, []);

  const handleSelectAmbient = (mode: AmbientSoundType) => {
    unlockAudioOnUserGesture();
    setAmbientMode(mode);
    if (mode === 'off') {
      stopAmbientSound();
    } else {
      startAmbientSound(mode, ambientVol);
    }
  };

  const sortedTasks = useMemo(() => {
    const open = sortActivitiesByTime(activities.filter((a) => !a.completed));
    const done = sortActivitiesByTime(activities.filter((a) => a.completed));
    return [...open, ...done];
  }, [activities]);

  const linkedTask = useMemo(
    () => activities.find((a) => a.id === pomodoro.linkedTaskId) || null,
    [activities, pomodoro.linkedTaskId]
  );

  const todaySessions = useMemo(
    () =>
      focusSessions
        .filter((s) => s.dateKey === todayKey)
        .sort((a, b) => b.completedAt - a.completedAt),
    [focusSessions, todayKey]
  );

  const progressRatio =
    pomodoro.targetSeconds > 0
      ? Math.max(0, Math.min(1, 1 - pomodoro.remainingSeconds / pomodoro.targetSeconds))
      : 0;

  const elapsedMinutes = Math.floor(
    Math.max(0, pomodoro.targetSeconds - pomodoro.remainingSeconds) / 60
  );

  const radius = 92;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progressRatio);

  const renderAmbientControls = () => (
    <div className="pt-4 mt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <div className="flex items-center gap-2 flex-wrap">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300">
          {ambientMode === 'off' ? (
            <VolumeX className="w-3.5 h-3.5" />
          ) : (
            <Volume2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
          )}
          <span>Ambient:</span>
        </span>
        <div className="inline-flex flex-wrap items-center gap-1">
          {AMBIENT_OPTIONS.map((opt) => {
            const active = ambientMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSelectAmbient(opt.id)}
                className={`btn-3d-sm px-2.5 py-1 text-xs font-medium rounded-md border whitespace-nowrap ${
                  active
                    ? 'bg-sky-50 dark:bg-sky-950/70 border-sky-300 dark:border-sky-400 text-sky-800 dark:text-white'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {ambientMode !== 'off' && (
        <label className="inline-flex items-center gap-2 text-xs text-slate-500 dark:text-slate-300">
          <span>Vol</span>
          <input
            type="range"
            min={0.04}
            max={0.5}
            step={0.02}
            value={ambientVol}
            onChange={(e) => {
              const v = parseFloat(e.target.value);
              setAmbientVol(v);
              setAmbientVolume(v);
            }}
            aria-label="Ambient volume"
            className="w-24 accent-sky-600 dark:accent-sky-400 cursor-pointer"
          />
        </label>
      )}
    </div>
  );

  const renderTimerRingAndButtons = () => (
    <div className="py-6 flex flex-col items-center justify-center">
      <div className="relative w-52 h-52 flex items-center justify-center">
        <svg viewBox="0 0 212 212" className="w-full h-full -rotate-90" aria-hidden="true">
          <circle
            cx="106"
            cy="106"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="8"
            className="text-slate-100 dark:text-slate-800"
          />
          <circle
            cx="106"
            cy="106"
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className={`transition-all duration-300 ${
              pomodoro.alarmActive
                ? 'text-red-500'
                : pomodoro.phase === 'break'
                ? 'text-emerald-500 dark:text-emerald-400'
                : 'text-sky-600 dark:text-sky-400'
            }`}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-300 mb-1">
            {pomodoro.alarmActive
              ? pomodoro.phase === 'focus'
                ? 'Focus complete'
                : 'Break complete'
              : pomodoro.phase === 'focus'
              ? 'Focus session'
              : 'Rest break'}
          </span>
          <span className="font-mono tabular-nums text-4xl sm:text-5xl font-bold text-slate-900 dark:text-white tracking-tight">
            {formatTimeSeconds(pomodoro.remainingSeconds)}
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-300 mt-1.5 max-w-[150px] truncate">
            {linkedTask ? linkedTask.title : 'Open focus'}
          </span>
        </div>
      </div>

      {/* Primary Controls */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
        {pomodoro.alarmActive ? (
          <button
            type="button"
            onClick={onStopAlarm}
            className="btn-3d-red inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-red-600 hover:bg-red-700 text-white rounded-lg"
          >
            <BellOff className="w-4 h-4" />
            <span>Stop Alarm</span>
          </button>
        ) : pomodoro.running ? (
          <button
            type="button"
            onClick={onPause}
            className="btn-3d-amber inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-amber-500 hover:bg-amber-600 text-white rounded-lg"
          >
            <Pause className="w-4 h-4" />
            <span>Pause</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onStart}
            className="btn-3d-sky inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-sky-600 hover:bg-sky-700 text-white rounded-lg"
          >
            <Play className="w-4 h-4" />
            <span>
              {pomodoro.remainingSeconds < pomodoro.targetSeconds ? 'Resume' : 'Start'}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={onReset}
          className="btn-3d inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-slate-700 dark:text-white bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 dark:hover:border-sky-400 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>

        <button
          type="button"
          onClick={onSkipPhase}
          className="btn-3d inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-slate-700 dark:text-white bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 dark:hover:border-sky-400 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700"
        >
          <SkipForward className="w-3.5 h-3.5" />
          <span>{pomodoro.phase === 'focus' ? 'Take Break' : 'Back to Focus'}</span>
        </button>

        {pomodoro.phase === 'focus' && elapsedMinutes >= 1 && !pomodoro.alarmActive && (
          <button
            type="button"
            onClick={onCompleteEarly}
            className="btn-3d-emerald inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Finish & Log {elapsedMinutes}m</span>
          </button>
        )}
      </div>
    </div>
  );

  // Fullscreen Distraction-Free Overlay
  if (distractionFree) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Distraction-free focus session"
        className="fixed inset-0 z-50 bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-4 sm:p-8 overflow-y-auto"
      >
        <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-sky-400/60 rounded-2xl p-6 sm:p-8 shadow-xl">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="min-w-0">
              <p className="text-xs font-medium text-sky-600 dark:text-sky-300">
                Distraction-Free Mode
              </p>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white truncate">
                {linkedTask ? linkedTask.title : 'Open Focus Session'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setDistractionFree(false)}
              className="btn-3d-sm inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-white bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 dark:hover:border-sky-400 rounded-lg shrink-0"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              <span>Exit Full Focus</span>
            </button>
          </div>

          {renderTimerRingAndButtons()}

          {linkedTask && (linkedTask.notes || (linkedTask.subtasks && linkedTask.subtasks.length > 0)) && (
            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              {linkedTask.notes && (
                <p className="text-xs text-slate-600 dark:text-slate-300">{linkedTask.notes}</p>
              )}
              {linkedTask.subtasks && linkedTask.subtasks.length > 0 && (
                <div className="space-y-1.5">
                  {linkedTask.subtasks.map((step) => (
                    <label
                      key={step.id}
                      className="flex items-center gap-2 text-xs cursor-pointer select-none"
                    >
                      <input
                        type="checkbox"
                        checked={step.done}
                        onChange={() => onToggleSubtask?.(linkedTask.id, step.id)}
                        className="w-3.5 h-3.5 rounded text-sky-600 border-slate-300 dark:border-slate-600"
                      />
                      <span
                        className={
                          step.done
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-slate-800 dark:text-slate-200'
                        }
                      >
                        {step.text}
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}

          {renderAmbientControls()}
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Main Pomodoro Workspace */}
      <section
        aria-label="Pomodoro Focus Timer"
        className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl p-5 sm:p-7"
      >
        {/* Preset Selector + Phase Switcher + Distraction-Free Toggle */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-5 border-b border-slate-100 dark:border-slate-800">
          <div
            role="tablist"
            aria-label="Pomodoro presets"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950/80 dark:border dark:border-slate-800 rounded-lg self-start"
          >
            {(
              [
                { id: '25-5', label: '25 / 5' },
                { id: '50-10', label: '50 / 10' },
                { id: 'custom', label: 'Custom' },
              ] as const
            ).map((preset) => {
              const active = pomodoro.preset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectPreset(preset.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'btn-3d-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200 dark:border-sky-400/75'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start">
            <div
              role="tablist"
              aria-label="Session phase"
              className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950/80 dark:border dark:border-slate-800 rounded-lg"
            >
              <button
                type="button"
                role="tab"
                aria-selected={pomodoro.phase === 'focus'}
                onClick={() => onSelectPhase('focus')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  pomodoro.phase === 'focus'
                    ? 'btn-3d-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200 dark:border-sky-400/75'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Focus</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={pomodoro.phase === 'break'}
                onClick={() => onSelectPhase('break')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  pomodoro.phase === 'break'
                    ? 'btn-3d-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200 dark:border-sky-400/75'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Coffee className="w-3.5 h-3.5" />
                <span>Break</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setDistractionFree(true)}
              className="btn-3d inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-white bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 dark:hover:border-sky-400 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
              title="Open Distraction-Free Fullscreen View"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Full Focus</span>
            </button>
          </div>
        </div>

        {/* Custom Duration Controls when 'custom' selected */}
        {pomodoro.preset === 'custom' && (
          <div className="mt-4 pb-4 border-b border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-3 text-xs">
            <div>
              <label
                htmlFor="pomodoro-custom-focus"
                className="block font-medium text-slate-700 dark:text-slate-200 mb-1"
              >
                Focus minutes
              </label>
              <input
                id="pomodoro-custom-focus"
                type="number"
                min={1}
                max={180}
                value={pomodoro.focusMinutes}
                onChange={(e) =>
                  onUpdateCustomDurations(
                    Math.max(1, Math.min(180, Number(e.target.value) || 1)),
                    pomodoro.breakMinutes
                  )
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 dark:focus:border-sky-400 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <div>
              <label
                htmlFor="pomodoro-custom-break"
                className="block font-medium text-slate-700 dark:text-slate-200 mb-1"
              >
                Break minutes
              </label>
              <input
                id="pomodoro-custom-break"
                type="number"
                min={1}
                max={60}
                value={pomodoro.breakMinutes}
                onChange={(e) =>
                  onUpdateCustomDurations(
                    pomodoro.focusMinutes,
                    Math.max(1, Math.min(60, Number(e.target.value) || 1))
                  )
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 dark:focus:border-sky-400 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>
        )}

        {renderTimerRingAndButtons()}
        {renderAmbientControls()}
      </section>

      {/* Task Linking & Today's Session Log */}
      <div className="lg:col-span-5 space-y-6">
        <section
          aria-label="Linked task"
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl p-5"
        >
          <div className="flex items-center gap-2 pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
            <Target className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Link to a Task
            </h3>
          </div>

          <label
            htmlFor="focus-task-select"
            className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5"
          >
            Choose a planner task to connect your focus minutes
          </label>
          <select
            id="focus-task-select"
            value={pomodoro.linkedTaskId || ''}
            onChange={(e) => onLinkTask(e.target.value || null)}
            className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-slate-200 dark:border-slate-700 dark:focus:border-sky-400 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            <option value="">Open Focus (not linked to a specific task)</option>
            {sortedTasks.map((act) => (
              <option key={act.id} value={act.id}>
                {act.completed ? '✓ ' : ''}
                {act.day} · {act.title} ({act.category})
              </option>
            ))}
          </select>

          {linkedTask && (
            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {linkedTask.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-300 mt-0.5">
                    {linkedTask.day} · {CATEGORIES[linkedTask.category].shortLabel}
                    {linkedTask.startTime ? ` · ${linkedTask.startTime}` : ''}
                  </p>
                  {linkedTask.notes && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5">
                      {linkedTask.notes}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onToggleTaskComplete(linkedTask.id)}
                  className={`btn-3d-sm inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border whitespace-nowrap shrink-0 ${
                    linkedTask.completed
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-500 text-emerald-700 dark:text-emerald-300'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-sky-400/60 text-slate-700 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-700'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{linkedTask.completed ? 'Completed' : 'Mark Done'}</span>
                </button>
              </div>

              {linkedTask.subtasks && linkedTask.subtasks.length > 0 && (
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-300">
                    Steps ({linkedTask.subtasks.filter((s) => s.done).length}/
                    {linkedTask.subtasks.length})
                  </div>
                  {linkedTask.subtasks.map((step) => (
                    <label
                      key={step.id}
                      className="flex items-center gap-2 text-xs cursor-pointer select-none"
                    >
                      <input
                        type="checkbox"
                        checked={step.done}
                        onChange={() => onToggleSubtask?.(linkedTask.id, step.id)}
                        className="w-3.5 h-3.5 rounded text-sky-600 border-slate-300 dark:border-slate-600"
                      />
                      <span
                        className={
                          step.done
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-slate-800 dark:text-slate-200'
                        }
                      >
                        {step.text}
                      </span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        <section
          aria-label="Today focus history"
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl p-5"
        >
          <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Today&apos;s Focus Log
            </h3>
            <span className="font-mono tabular-nums text-xs font-semibold text-sky-700 dark:text-sky-300">
              {todayFocusMinutes}m total today
            </span>
          </div>

          {todaySessions.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-300 py-4">
              Completed focus sessions appear here and feed directly into your streak, calendar
              heatmap, and weekly retrospective.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {todaySessions.map((session) => (
                <li
                  key={session.id}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 dark:text-white truncate">
                      {session.taskTitle || 'Open Focus Session'}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-300">
                      {new Date(session.completedAt).toLocaleTimeString(undefined, {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                      {session.category ? ` · ${session.category}` : ''}
                    </p>
                  </div>
                  <span className="font-mono tabular-nums font-semibold text-slate-800 dark:text-sky-300 shrink-0">
                    +{session.minutes}m
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
