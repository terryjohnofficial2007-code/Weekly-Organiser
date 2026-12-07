import React, { useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { CATEGORIES, DAYS, TIMER_PRESETS } from '../lib/constants';
import {
  autoDetectCategory,
  calculateDurationSeconds,
  isOvernightTimeRange,
} from '../lib/utils';
import type { Activity, CategoryKey, DayName, SubtaskItem } from '../types/planner';

interface ActivityModalProps {
  isOpen: boolean;
  initialActivity: Activity | null;
  defaultDay: DayName;
  onClose: () => void;
  onSave: (payload: Omit<Activity, 'id' | 'completed'> & { id?: string }) => void;
}

export const ActivityModal: React.FC<ActivityModalProps> = ({
  isOpen,
  initialActivity,
  defaultDay,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [day, setDay] = useState<DayName>(defaultDay);
  const [category, setCategory] = useState<CategoryKey | 'AUTO'>('AUTO');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [durationMinutes, setDurationMinutes] = useState<number>(25);
  const [recurring, setRecurring] = useState(false);
  const [notes, setNotes] = useState('');
  const [subtasks, setSubtasks] = useState<SubtaskItem[]>([]);
  const [newStepText, setNewStepText] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (initialActivity) {
      setTitle(initialActivity.title);
      setDay(initialActivity.day);
      setCategory(initialActivity.category);
      setStartTime(initialActivity.startTime || '');
      setEndTime(initialActivity.endTime || '');
      setDurationMinutes(
        initialActivity.durationMinutes ||
          Math.round(
            calculateDurationSeconds(
              initialActivity.startTime,
              initialActivity.endTime,
              25
            ) / 60
          )
      );
      setRecurring(Boolean(initialActivity.recurring));
      setNotes(initialActivity.notes || '');
      setSubtasks(initialActivity.subtasks ? [...initialActivity.subtasks] : []);
      setNewStepText('');
    } else {
      setTitle('');
      setDay(defaultDay);
      setCategory('AUTO');
      setStartTime('');
      setEndTime('');
      setDurationMinutes(25);
      setRecurring(false);
      setNotes('');
      setSubtasks([]);
      setNewStepText('');
    }
  }, [isOpen, initialActivity, defaultDay]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const hasTimeRange = Boolean(startTime && endTime);
  const computedTimeMinutes = hasTimeRange
    ? Math.round(calculateDurationSeconds(startTime, endTime) / 60)
    : durationMinutes;
  const overnight = isOvernightTimeRange(startTime, endTime);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedTitle = title.trim();
    if (!cleanedTitle) return;

    const resolvedCategory: CategoryKey =
      category === 'AUTO' ? autoDetectCategory(cleanedTitle) : category;

    onSave({
      id: initialActivity?.id,
      title: cleanedTitle,
      day,
      category: resolvedCategory,
      startTime: startTime || undefined,
      endTime: endTime || undefined,
      durationMinutes: hasTimeRange ? computedTimeMinutes : Math.max(1, durationMinutes),
      recurring,
      notes: notes.trim() || undefined,
      subtasks: subtasks.length > 0 ? subtasks : undefined,
    });
  };

  const addSubtaskStep = () => {
    const cleaned = newStepText.trim();
    if (!cleaned) return;
    setSubtasks((prev) => [
      ...prev,
      { id: crypto.randomUUID(), text: cleaned, done: false },
    ]);
    setNewStepText('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="activity-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-sky-400/55 rounded-xl w-full max-w-md p-6 shadow-xl">
        <div className="flex items-center justify-between mb-5">
          <h3
            id="activity-modal-title"
            className="font-display text-lg font-bold text-slate-900 dark:text-white"
          >
            {initialActivity ? 'Edit Task' : 'Add Task'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-400 dark:text-slate-300 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="task-title-input"
              className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1"
            >
              Task title
            </label>
            <input
              id="task-title-input"
              type="text"
              required
              autoFocus
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Team Sync, Code Feature, Gym Session"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 dark:focus:border-sky-400 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500 dark:focus:ring-sky-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="task-day-select"
                className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1"
              >
                Day
              </label>
              <select
                id="task-day-select"
                value={day}
                onChange={(e) => setDay(e.target.value as DayName)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 dark:focus:border-sky-400 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500 dark:focus:ring-sky-400"
              >
                {DAYS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="task-category-select"
                className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1"
              >
                Category
              </label>
              <select
                id="task-category-select"
                value={category}
                onChange={(e) => setCategory(e.target.value as CategoryKey | 'AUTO')}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 dark:focus:border-sky-400 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500 dark:focus:ring-sky-400"
              >
                <option value="AUTO">Auto-Detect</option>
                {(Object.keys(CATEGORIES) as CategoryKey[]).map((key) => (
                  <option key={key} value={key}>
                    {CATEGORIES[key].name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="task-start-time"
                className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1"
              >
                Start time (optional)
              </label>
              <input
                id="task-start-time"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 dark:focus:border-sky-400 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500 dark:focus:ring-sky-400"
              />
            </div>

            <div>
              <label
                htmlFor="task-end-time"
                className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1"
              >
                End time (optional)
              </label>
              <input
                id="task-end-time"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 dark:focus:border-sky-400 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500 dark:focus:ring-sky-400"
              />
            </div>
          </div>

          {/* Timer Duration Presets */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
                Countdown duration
              </span>
              <span className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-300">
                {hasTimeRange
                  ? `${computedTimeMinutes}m from schedule${overnight ? ' (overnight)' : ''}`
                  : `${durationMinutes}m`}
              </span>
            </div>

            {!hasTimeRange && (
              <div className="flex flex-wrap items-center gap-1.5">
                {TIMER_PRESETS.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setDurationMinutes(mins)}
                    className={`px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-md border ${
                      durationMinutes === mins
                        ? 'btn-3d-sky-sm bg-sky-600 border-sky-600 dark:border-sky-400 text-white'
                        : 'btn-3d-sm bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700 dark:hover:border-sky-400 text-slate-700 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {mins}m
                  </button>
                ))}
                <input
                  type="number"
                  min={1}
                  max={360}
                  value={durationMinutes}
                  onChange={(e) =>
                    setDurationMinutes(Math.max(1, Math.min(360, Number(e.target.value) || 1)))
                  }
                  aria-label="Custom minutes"
                  className="w-16 px-2 py-1 text-xs font-mono tabular-nums rounded-md border border-slate-200 dark:border-slate-700 dark:focus:border-sky-400 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500 dark:focus:ring-sky-400"
                />
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="task-notes-input"
              className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1"
            >
              Notes (optional)
            </label>
            <textarea
              id="task-notes-input"
              rows={2}
              maxLength={400}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add additional details or reminders..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 dark:focus:border-sky-400 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500 dark:focus:ring-sky-400 resize-none"
            />
          </div>

          {/* Checklist Sub-steps */}
          <div>
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Checklist sub-steps (optional)
            </span>
            {subtasks.length > 0 && (
              <ul className="space-y-1.5 mb-2 max-h-28 overflow-y-auto pr-1">
                {subtasks.map((step) => (
                  <li key={step.id} className="flex items-center justify-between gap-2 text-xs">
                    <label className="flex items-center gap-2 min-w-0 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={step.done}
                        onChange={() =>
                          setSubtasks((prev) =>
                            prev.map((s) => (s.id === step.id ? { ...s, done: !s.done } : s))
                          )
                        }
                        className="w-3.5 h-3.5 rounded text-sky-600 border-slate-300 dark:border-slate-600 shrink-0"
                      />
                      <span
                        className={`truncate ${
                          step.done
                            ? 'line-through text-slate-400'
                            : 'text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {step.text}
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setSubtasks((prev) => prev.filter((s) => s.id !== step.id))}
                      aria-label={`Remove step ${step.text}`}
                      className="p-1 text-slate-400 hover:text-red-500 shrink-0"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={newStepText}
                maxLength={100}
                onChange={(e) => setNewStepText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addSubtaskStep();
                  }
                }}
                placeholder="Add a step and press Enter..."
                className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              <button
                type="button"
                onClick={addSubtaskStep}
                className="btn-3d-sm inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-white rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                <Plus className="w-3 h-3" />
                <span>Add</span>
              </button>
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={recurring}
              onChange={(e) => setRecurring(e.target.checked)}
              className="w-4 h-4 rounded text-sky-600 focus:ring-sky-400 border-slate-300 dark:border-slate-500"
            />
            <span>Repeat weekly (stays unchecked when starting a new week)</span>
          </label>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="btn-3d px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-white bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-3d-sky px-5 py-2 text-xs sm:text-sm font-semibold bg-sky-600 hover:bg-sky-700 text-white rounded-lg"
            >
              Save Task
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
