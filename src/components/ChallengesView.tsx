import React, { useState } from 'react';
import { CheckCircle2, Plus, Trash2, Trophy } from 'lucide-react';
import type { ComputedChallenge } from '../lib/progressEngine';
import type { ChallengeMetric } from '../types/planner';

interface ChallengesViewProps {
  weekKey: string;
  challenges: ComputedChallenge[];
  onToggleChallenge: (challengeId: string) => void;
  onAddCustomChallenge: (payload: {
    title: string;
    metric: ChallengeMetric;
    target: number;
  }) => void;
  onRemoveChallenge: (challengeId: string) => void;
  onOpenFocus: () => void;
}

const METRIC_LABELS: Record<ChallengeMetric, { label: string; unit: string }> = {
  tasks: { label: 'Tasks completed', unit: 'tasks' },
  focusMinutes: { label: 'Focus minutes', unit: 'min' },
  focusSessions: { label: 'Focus sessions', unit: 'sessions' },
  activeDays: { label: 'Active days', unit: 'days' },
  categories: { label: 'Distinct categories', unit: 'categories' },
};

export const ChallengesView: React.FC<ChallengesViewProps> = ({
  weekKey,
  challenges,
  onToggleChallenge,
  onAddCustomChallenge,
  onRemoveChallenge,
  onOpenFocus,
}) => {
  const [showCreate, setShowCreate] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customMetric, setCustomMetric] = useState<ChallengeMetric>('tasks');
  const [customTarget, setCustomTarget] = useState(5);

  const activeList = challenges.filter((c) => c.active);
  const optionalList = challenges.filter((c) => !c.active);
  const completedCount = activeList.filter((c) => c.isComplete).length;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customTitle.trim();
    if (!cleaned) return;
    onAddCustomChallenge({
      title: cleaned,
      metric: customMetric,
      target: Math.max(1, Math.min(500, customTarget)),
    });
    setCustomTitle('');
    setCustomTarget(5);
    setShowCreate(false);
  };

  const renderChallengeRow = (ch: ComputedChallenge) => {
    const unit = METRIC_LABELS[ch.metric].unit;
    return (
      <div
        key={ch.id}
        className={`rounded-xl border p-4 transition-colors ${
          ch.isComplete
            ? 'bg-emerald-50/60 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-500/60'
            : ch.active
            ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-sky-400/60'
            : 'bg-white/70 dark:bg-slate-900/70 border-slate-200 dark:border-slate-800'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                {ch.title}
              </h4>
              {ch.isComplete && (
                <CheckCircle2
                  className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0"
                  aria-label="Challenge complete"
                />
              )}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{ch.description}</p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono tabular-nums text-xs font-semibold text-slate-800 dark:text-slate-200">
              {ch.currentValue}/{ch.target} {unit}
            </span>
            <button
              type="button"
              onClick={() => onToggleChallenge(ch.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border whitespace-nowrap ${
                ch.active
                  ? 'btn-3d-sm bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-700'
                  : 'btn-3d-sky-sm bg-sky-600 border-sky-600 text-white hover:bg-sky-700'
              }`}
            >
              {ch.active ? 'Pause' : 'Accept'}
            </button>
            {ch.isCustom && (
              <button
                type="button"
                onClick={() => onRemoveChallenge(ch.id)}
                aria-label={`Remove ${ch.title}`}
                className="p-1.5 text-slate-400 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="mt-3 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${
              ch.isComplete
                ? 'bg-emerald-600 dark:bg-emerald-400'
                : 'bg-sky-600 dark:bg-sky-400'
            }`}
            style={{ width: `${ch.progressPct}%` }}
          />
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header Summary */}
      <section
        aria-label="Weekly Challenges Overview"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Weekly Challenges · {weekKey}
            </h2>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
            Optional gentle goals that update automatically from your completed tasks and focus
            sessions. {completedCount}/{activeList.length} active challenges completed this week.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenFocus}
            className="btn-3d px-3 py-2 text-xs font-medium text-slate-700 dark:text-white bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-sky-400/60 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
          >
            Log Focus Time
          </button>
          <button
            type="button"
            onClick={() => setShowCreate((prev) => !prev)}
            className="btn-3d-sky inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-sky-600 hover:bg-sky-700 text-white rounded-lg whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Custom Goal</span>
          </button>
        </div>
      </section>

      {/* Optional Custom Challenge Creator */}
      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-sky-400/70 rounded-xl p-5 space-y-4"
        >
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            Create Personal Weekly Challenge
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
            <div className="sm:col-span-2">
              <label
                htmlFor="challenge-title-input"
                className="block font-medium text-slate-700 dark:text-slate-200 mb-1"
              >
                Challenge name
              </label>
              <input
                id="challenge-title-input"
                type="text"
                required
                maxLength={80}
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="e.g., Ship 6 tasks before Friday"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label
                htmlFor="challenge-metric-select"
                className="block font-medium text-slate-700 dark:text-slate-200 mb-1"
              >
                Tracked metric
              </label>
              <select
                id="challenge-metric-select"
                value={customMetric}
                onChange={(e) => setCustomMetric(e.target.value as ChallengeMetric)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                {(Object.keys(METRIC_LABELS) as ChallengeMetric[]).map((m) => (
                  <option key={m} value={m}>
                    {METRIC_LABELS[m].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="challenge-target-input"
                className="block font-medium text-slate-700 dark:text-slate-200 mb-1"
              >
                Target
              </label>
              <input
                id="challenge-target-input"
                type="number"
                min={1}
                max={500}
                value={customTarget}
                onChange={(e) =>
                  setCustomTarget(Math.max(1, Math.min(500, Number(e.target.value) || 1)))
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="btn-3d px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-3d-sky px-4 py-2 text-xs font-semibold bg-sky-600 hover:bg-sky-700 text-white rounded-lg"
            >
              Add Challenge
            </button>
          </div>
        </form>
      )}

      {/* Active Challenges */}
      <section aria-label="Active weekly challenges" className="space-y-3">
        <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-300">
          Active This Week ({activeList.length})
        </h3>
        {activeList.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-6 text-center">
            <p className="text-sm font-medium text-slate-800 dark:text-white">
              No active challenges selected
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-300 mt-1">
              Challenges are always optional—accept one below whenever you want an extra target.
            </p>
          </div>
        ) : (
          <div className="space-y-3">{activeList.map(renderChallengeRow)}</div>
        )}
      </section>

      {/* Optional Pool */}
      {optionalList.length > 0 && (
        <section aria-label="Optional challenges" className="space-y-3">
          <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            More Optional Challenges ({optionalList.length})
          </h3>
          <div className="space-y-3">{optionalList.map(renderChallengeRow)}</div>
        </section>
      )}
    </div>
  );
};
