import React from 'react';
import {
  CalendarDays,
  CalendarRange,
  List,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { CATEGORIES } from '../lib/constants';
import type { CategoryKey, ViewMode } from '../types/planner';

interface ToolbarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  categoryFilter: CategoryKey | 'ALL';
  onCategoryFilterChange: (cat: CategoryKey | 'ALL') => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  completedCount: number;
  totalCount: number;
  onOpenAdd: () => void;
  onStartNewWeek: () => void;
}

export const Toolbar: React.FC<ToolbarProps> = ({
  searchQuery,
  onSearchChange,
  categoryFilter,
  onCategoryFilterChange,
  viewMode,
  onViewModeChange,
  completedCount,
  totalCount,
  onOpenAdd,
  onStartNewWeek,
}) => {
  return (
    <div className="flex flex-col gap-3 mb-5 lg:flex-row lg:items-center lg:justify-between">
      {/* Left: Primary CTA, Search, Category Filter */}
      <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0">
        <button
          type="button"
          onClick={onOpenAdd}
          className="btn-3d-sky inline-flex items-center justify-center gap-1.5 bg-sky-600 hover:bg-sky-700 text-white font-semibold text-xs sm:text-sm px-4 py-2.5 rounded-lg whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Task</span>
        </button>

        <div className="relative flex-1 min-w-[180px] max-w-xs">
          <Search className="w-3.5 h-3.5 text-slate-400 dark:text-slate-300 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search tasks or notes..."
            aria-label="Search tasks or notes"
            className="w-full pl-8 pr-8 py-2 text-xs sm:text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 dark:focus:border-sky-400 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 dark:focus:ring-sky-400"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:text-slate-300 dark:hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => onCategoryFilterChange(e.target.value as CategoryKey | 'ALL')}
          aria-label="Filter by category"
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 dark:focus:border-sky-400 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500 dark:focus:ring-sky-400 shrink-0"
        >
          <option value="ALL">All Categories</option>
          {(Object.keys(CATEGORIES) as CategoryKey[]).map((key) => (
            <option key={key} value={key}>
              {CATEGORIES[key].name}
            </option>
          ))}
        </select>
      </div>

      {/* Right: Completion Stat, New Week Action, View Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2.5 shrink-0">
        <div className="text-xs text-slate-500 dark:text-slate-300 whitespace-nowrap">
          Completed{' '}
          <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
            {completedCount}/{totalCount}
          </span>
        </div>

        {completedCount > 0 && (
          <button
            type="button"
            onClick={onStartNewWeek}
            className="btn-3d inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-white bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 dark:hover:border-sky-400 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            title="Clear completed one-off tasks and reset recurring tasks"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>New Week</span>
          </button>
        )}

        <div
          role="tablist"
          aria-label="Planner layout"
          className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-950/80 dark:border dark:border-slate-800 p-1 rounded-lg shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'today'}
            onClick={() => onViewModeChange('today')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'today'
                ? 'btn-3d-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200 dark:border-sky-400/75'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Today</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'grid'}
            onClick={() => onViewModeChange('grid')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'grid'
                ? 'btn-3d-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200 dark:border-sky-400/75'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <CalendarRange className="w-3.5 h-3.5" />
            <span>Grid</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'list'}
            onClick={() => onViewModeChange('list')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'list'
                ? 'btn-3d-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200 dark:border-sky-400/75'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>List</span>
          </button>
        </div>
      </div>
    </div>
  );
};
