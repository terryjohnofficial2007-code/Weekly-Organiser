import React, { useState } from 'react';
import { BarChart3, BookOpen, Clock, Compass, Home, Trophy } from 'lucide-react';
import { formatTimeSeconds } from '../lib/utils';
import type { AppDestination, PomodoroState } from '../types/planner';
import { ExternalLibrariesModal } from './ExternalLibrariesModal';

interface DestinationNavProps {
  active: AppDestination;
  onSelect: (dest: AppDestination) => void;
  pomodoro: PomodoroState;
  activeChallengesCount: number;
  levelNumber: number;
}

export const DestinationNav: React.FC<DestinationNavProps> = ({
  active,
  onSelect,
  pomodoro,
  activeChallengesCount,
  levelNumber,
}) => {
  const [librariesOpen, setLibrariesOpen] = useState(false);

  const items: Array<{
    id: AppDestination;
    label: string;
    icon: React.ReactNode;
    meta?: string;
  }> = [
    {
      id: 'home',
      label: 'Home',
      icon: <Home className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'progress',
      label: 'Progress',
      icon: <BarChart3 className="w-4 h-4 shrink-0" />,
      meta: `Lv ${levelNumber}`,
    },
    {
      id: 'focus',
      label: 'Focus',
      icon: <Clock className="w-4 h-4 shrink-0" />,
      meta: pomodoro.running
        ? formatTimeSeconds(pomodoro.remainingSeconds)
        : pomodoro.alarmActive
        ? 'Done'
        : undefined,
    },
    {
      id: 'challenges',
      label: 'Challenges',
      icon: <Trophy className="w-4 h-4 shrink-0" />,
      meta: activeChallengesCount > 0 ? String(activeChallengesCount) : undefined,
    },
  ];

  return (
    <>
      <nav
        aria-label="Primary destinations"
        className="mb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3.5"
      >
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 w-full sm:w-auto">
          <div
            role="tablist"
            aria-label="Planner destinations"
            className="grid grid-cols-4 sm:inline-flex items-stretch sm:items-center gap-1.5 w-full sm:w-auto"
          >
            {items.map((item) => {
              const isActive = active === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onSelect(item.id)}
                  className={`btn-3d-sm min-w-0 inline-flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2 px-1.5 sm:px-3.5 py-2 sm:py-2.5 min-h-[44px] sm:min-h-[40px] rounded-lg text-[11px] sm:text-sm font-medium border whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:focus-visible:ring-sky-400 ${
                    isActive
                      ? 'bg-sky-50 text-sky-900 border-sky-300 dark:bg-slate-900 dark:text-white dark:border-sky-400'
                      : 'bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-white dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-white dark:hover:border-slate-700'
                  }`}
                >
                  <span className="inline-flex items-center gap-1 sm:contents">
                    {item.icon}
                    {item.meta && (
                      <span
                        className={`sm:order-3 font-mono tabular-nums text-[10px] sm:text-[11px] leading-none ${
                          isActive
                            ? 'text-sky-700 dark:text-sky-300'
                            : 'text-slate-400 dark:text-slate-400'
                        }`}
                      >
                        {item.meta}
                      </span>
                    )}
                  </span>
                  <span className="sm:order-2 truncate max-w-full leading-tight">{item.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setLibrariesOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={librariesOpen}
            className="btn-3d-sm inline-flex items-center justify-center gap-2 px-3.5 py-2 sm:py-2.5 min-h-[40px] rounded-lg text-xs sm:text-sm font-medium border bg-white dark:bg-slate-950 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-white dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-white dark:hover:border-sky-400 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 dark:focus-visible:ring-sky-400"
          >
            <BookOpen className="w-4 h-4 shrink-0 text-sky-600 dark:text-sky-400" />
            <span>External Libraries</span>
          </button>
        </div>

        <div className="hidden lg:flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-300 whitespace-nowrap shrink-0">
          <Compass className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
          <span>Steady momentum over perfection</span>
        </div>
      </nav>

      <ExternalLibrariesModal isOpen={librariesOpen} onClose={() => setLibrariesOpen(false)} />
    </>
  );
};
