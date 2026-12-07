import type {
  Activity,
  CategoryKey,
  ChallengeMetric,
  DailyCompletionRecord,
  ProgressState,
  StreakSettings,
  WeeklyChallengeItem,
  WeeklyRetroSnapshot,
} from '../types/planner';
import {
  BADGE_DEFINITIONS,
  CHALLENGE_TEMPLATES,
  STREAK_MILESTONES,
  XP_LEVELS,
} from './constants';
import {
  computeStreakSummary,
  formatDateKey,
  getCurrentWeekDateKeys,
  getTodayDateKey,
  type StreakSummary,
} from './utils';

export function getCurrentIsoWeekKey(date = new Date()): string {
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dayNum = (target.getDay() + 6) % 7;
  target.setDate(target.getDate() - dayNum + 3);
  const firstThursday = new Date(target.getFullYear(), 0, 4);
  const firstDayNum = (firstThursday.getDay() + 6) % 7;
  firstThursday.setDate(firstThursday.getDate() - firstDayNum + 3);
  const weekNum = 1 + Math.round((target.getTime() - firstThursday.getTime()) / (7 * 86400000));
  return `${target.getFullYear()}-W${String(weekNum).padStart(2, '0')}`;
}

export interface ComebackStatus {
  needsGentleResume: boolean;
  daysSinceLastEffort: number;
  lastActiveDateKey: string | null;
  hasReturnedToday: boolean;
  previousBestStreak: number;
  totalActiveDays: number;
  headline: string;
  message: string;
}

export interface HeatmapCell {
  dateKey: string;
  label: string;
  weekdayIndex: number; // 0 = Mon .. 6 = Sun
  completedCount: number;
  focusMinutes: number;
  visited: boolean;
  frozen: boolean;
  level: 0 | 1 | 2 | 3 | 4;
  isToday: boolean;
  isFuture: boolean;
}

export interface HeatmapWeekColumn {
  weekStartKey: string;
  monthLabel?: string;
  cells: HeatmapCell[];
}

export interface ComputedBadge {
  id: string;
  title: string;
  description: string;
  category: 'streak' | 'focus' | 'consistency' | 'comeback';
  unlocked: boolean;
  unlockedAt?: number;
  progressCurrent: number;
  progressTarget: number;
}

export interface ComputedChallenge extends WeeklyChallengeItem {
  currentValue: number;
  progressPct: number;
  isComplete: boolean;
}

export interface UnifiedProgressReport {
  streakSummary: StreakSummary;
  weekKey: string;
  xp: {
    totalXp: number;
    level: number;
    levelTitle: string;
    nextLevelTitle: string | null;
    currentLevelXp: number;
    nextLevelXp: number | null;
    progressPct: number;
  };
  milestones: Array<{
    days: number;
    title: string;
    summary: string;
    streakReached: boolean;
    activeDaysReached: boolean;
    currentStreakProgress: number;
    activeDaysProgress: number;
  }>;
  comeback: ComebackStatus;
  weeklyRetro: WeeklyRetroSnapshot & {
    activeDaysThisWeek: number;
    sessionsThisWeek: number;
  };
  heatmapColumns: HeatmapWeekColumn[];
  badges: ComputedBadge[];
  challenges: ComputedChallenge[];
  records: {
    totalTasksCompleted: number;
    totalFocusMinutes: number;
    totalFocusSessions: number;
    totalActiveDays: number;
    longestStreak: number;
    bestSingleDayTasks: number;
    bestSingleDayTasksDate: string | null;
    bestSingleDayFocus: number;
    bestSingleDayFocusDate: string | null;
    comebacksCount: number;
  };
}

function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function diffDays(fromKey: string, toKey: string): number {
  const a = parseDateKey(fromKey);
  const b = parseDateKey(toKey);
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}

function hasMeaningfulEffort(rec: DailyCompletionRecord | undefined): boolean {
  if (!rec) return false;
  return rec.completedCount > 0 || rec.focusMinutes > 0;
}

export function computeComebackStatus(
  history: Record<string, DailyCompletionRecord>,
  streakSummary: StreakSummary
): ComebackStatus {
  const todayKey = getTodayDateKey();
  const todayRec = history[todayKey];
  const hasEffortToday = hasMeaningfulEffort(todayRec);

  const effortDates = Object.entries(history)
    .filter(([k, rec]) => k < todayKey && hasMeaningfulEffort(rec))
    .map(([k]) => k)
    .sort();

  const lastActiveDateKey = effortDates.length > 0 ? effortDates[effortDates.length - 1] : null;
  const daysSinceLastEffort = lastActiveDateKey ? Math.max(0, diffDays(lastActiveDateKey, todayKey)) : 0;

  // Missed at least 1 full day between last effort and today (i.e. gap >= 2 days)
  const hadGap = lastActiveDateKey !== null && daysSinceLastEffort >= 2;
  const needsGentleResume = hadGap && !hasEffortToday;
  const hasReturnedToday = hadGap && hasEffortToday;

  let headline = 'Steady progress keeps momentum light';
  let message =
    'Your history stays with you even when life gets busy. Complete one small task or focus block whenever you are ready.';

  if (needsGentleResume) {
    const missedCount = daysSinceLastEffort - 1;
    headline = `Welcome back after ${missedCount} ${missedCount === 1 ? 'day' : 'days'} away`;
    message = `Nothing was lost—your ${streakSummary.totalActiveDays} active days and achievements remain intact. Finish one task or a 5-minute focus session today to spark your comeback.`;
  } else if (hasReturnedToday) {
    headline = 'Comeback sparked today';
    message =
      'You picked your rhythm right back up. Consistency is built by returning calmly after a pause.';
  }

  return {
    needsGentleResume,
    daysSinceLastEffort,
    lastActiveDateKey,
    hasReturnedToday,
    previousBestStreak: streakSummary.longestStreak,
    totalActiveDays: streakSummary.totalActiveDays,
    headline,
    message,
  };
}

export function buildActivityHeatmap(
  history: Record<string, DailyCompletionRecord>,
  settings: StreakSettings,
  weeksCount = 20
): HeatmapWeekColumn[] {
  const today = new Date();
  const todayKey = formatDateKey(today);
  const frozenSet = new Set(settings.frozenDates);

  // Align end of final column to Sunday of the current week
  const jsDay = today.getDay();
  const mondayOffset = jsDay === 0 ? -6 : 1 - jsDay;
  const currentMonday = new Date(today.getFullYear(), today.getMonth(), today.getDate() + mondayOffset);

  const firstMonday = new Date(currentMonday);
  firstMonday.setDate(currentMonday.getDate() - (weeksCount - 1) * 7);

  const columns: HeatmapWeekColumn[] = [];
  let prevMonth = -1;

  for (let w = 0; w < weeksCount; w++) {
    const weekStart = new Date(firstMonday);
    weekStart.setDate(firstMonday.getDate() + w * 7);
    const weekStartKey = formatDateKey(weekStart);

    const monthIndex = weekStart.getMonth();
    const monthLabel =
      monthIndex !== prevMonth
        ? weekStart.toLocaleDateString(undefined, { month: 'short' })
        : undefined;
    prevMonth = monthIndex;

    const cells: HeatmapCell[] = [];
    for (let d = 0; d < 7; d++) {
      const cellDate = new Date(weekStart);
      cellDate.setDate(weekStart.getDate() + d);
      const dateKey = formatDateKey(cellDate);
      const rec = history[dateKey];
      const completedCount = rec?.completedCount ?? 0;
      const focusMinutes = rec?.focusMinutes ?? 0;
      const visited = Boolean(rec?.visited);
      const frozen = frozenSet.has(dateKey);
      const isFuture = dateKey > todayKey;

      let level: 0 | 1 | 2 | 3 | 4 = 0;
      if (!isFuture) {
        const points = completedCount * 2 + Math.floor(focusMinutes / 15) + (visited ? 0.5 : 0) + (frozen ? 1 : 0);
        if (points >= 7) level = 4;
        else if (points >= 4) level = 3;
        else if (points >= 2) level = 2;
        else if (points > 0) level = 1;
      }

      cells.push({
        dateKey,
        label: cellDate.toLocaleDateString(undefined, {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
        }),
        weekdayIndex: d,
        completedCount,
        focusMinutes,
        visited,
        frozen,
        level,
        isToday: dateKey === todayKey,
        isFuture,
      });
    }

    columns.push({ weekStartKey, monthLabel, cells });
  }

  return columns;
}

export function getChallengeMetricValue(
  metric: ChallengeMetric,
  weekKeys: string[],
  history: Record<string, DailyCompletionRecord>,
  progressState: ProgressState
): number {
  const weekSet = new Set(weekKeys);
  if (metric === 'tasks') {
    return weekKeys.reduce((sum, k) => sum + (history[k]?.completedCount ?? 0), 0);
  }
  if (metric === 'focusMinutes') {
    return weekKeys.reduce((sum, k) => sum + (history[k]?.focusMinutes ?? 0), 0);
  }
  if (metric === 'focusSessions') {
    return progressState.focusSessions.filter((s) => weekSet.has(s.dateKey)).length;
  }
  if (metric === 'activeDays') {
    return weekKeys.filter((k) => {
      const r = history[k];
      return Boolean(r && (r.visited || r.completedCount > 0 || r.focusMinutes > 0));
    }).length;
  }
  if (metric === 'categories') {
    const activeCats = new Set<CategoryKey>();
    for (const k of weekKeys) {
      const cats = history[k]?.categoryCounts || {};
      for (const [catKey, cnt] of Object.entries(cats)) {
        if ((cnt ?? 0) > 0) activeCats.add(catKey as CategoryKey);
      }
    }
    return activeCats.size;
  }
  return 0;
}

export function ensureCurrentWeekChallenges(
  existing: WeeklyChallengeItem[],
  weekKey = getCurrentIsoWeekKey()
): WeeklyChallengeItem[] {
  const thisWeek = existing.filter((c) => c.weekKey === weekKey);
  if (thisWeek.length > 0) return existing;

  const seeded: WeeklyChallengeItem[] = CHALLENGE_TEMPLATES.map((tpl, idx) => ({
    id: `${weekKey}-${tpl.templateId}`,
    weekKey,
    title: tpl.title,
    description: tpl.description,
    metric: tpl.metric,
    target: tpl.target,
    active: idx < 2, // Default two gentle starter challenges active; user can opt into any
  }));

  return [...existing, ...seeded];
}

export function computeUnifiedProgress(
  activities: Activity[],
  history: Record<string, DailyCompletionRecord>,
  settings: StreakSettings,
  progressState: ProgressState
): UnifiedProgressReport {
  const streakSummary = computeStreakSummary(history, settings);
  const weekKey = getCurrentIsoWeekKey();
  const weekKeys = getCurrentWeekDateKeys();
  const weekSet = new Set(weekKeys);

  // Aggregate real lifetime totals strictly from centralized records
  let totalTasksCompleted = 0;
  let totalFocusMinutes = 0;
  let bestSingleDayTasks = 0;
  let bestSingleDayTasksDate: string | null = null;
  let bestSingleDayFocus = 0;
  let bestSingleDayFocusDate: string | null = null;

  for (const [dateKey, rec] of Object.entries(history)) {
    const c = rec.completedCount ?? 0;
    const f = rec.focusMinutes ?? 0;
    totalTasksCompleted += c;
    totalFocusMinutes += f;
    if (c > bestSingleDayTasks) {
      bestSingleDayTasks = c;
      bestSingleDayTasksDate = dateKey;
    }
    if (f > bestSingleDayFocus) {
      bestSingleDayFocus = f;
      bestSingleDayFocusDate = dateKey;
    }
  }

  const totalFocusSessions = progressState.focusSessions.length;
  const totalActiveDays = streakSummary.totalActiveDays;

  // Weekly retrospective computed from current week keys + current planner tasks
  let weekTasksCompleted = 0;
  let weekFocusMinutes = 0;
  let activeDaysThisWeek = 0;
  let mostProductiveDay = 'No activity yet';
  let bestDayScore = 0;
  const weekCategories = new Set<CategoryKey>();

  for (const wk of weekKeys) {
    const rec = history[wk];
    if (!rec) continue;
    const tasks = rec.completedCount ?? 0;
    const mins = rec.focusMinutes ?? 0;
    weekTasksCompleted += tasks;
    weekFocusMinutes += mins;
    if (rec.visited || tasks > 0 || mins > 0) {
      activeDaysThisWeek += 1;
    }
    for (const [cat, cnt] of Object.entries(rec.categoryCounts || {})) {
      if ((cnt ?? 0) > 0) weekCategories.add(cat as CategoryKey);
    }
    const dayScore = tasks * 20 + mins;
    if (dayScore > bestDayScore) {
      bestDayScore = dayScore;
      mostProductiveDay = parseDateKey(wk).toLocaleDateString(undefined, { weekday: 'long' });
    }
  }

  const carriedForward = activities.filter((a) => !a.completed).length;
  const denominator = weekTasksCompleted + carriedForward;
  const completionRate =
    denominator > 0 ? Math.round((weekTasksCompleted / denominator) * 100) : 0;

  const sessionsThisWeek = progressState.focusSessions.filter((s) =>
    weekSet.has(s.dateKey)
  ).length;

  // Challenges for current week
  const weekChallenges = ensureCurrentWeekChallenges(progressState.challenges, weekKey).filter(
    (c) => c.weekKey === weekKey
  );

  const computedChallenges: ComputedChallenge[] = weekChallenges.map((ch) => {
    const currentValue = getChallengeMetricValue(ch.metric, weekKeys, history, progressState);
    const progressPct = Math.min(100, Math.round((currentValue / Math.max(1, ch.target)) * 100));
    const isComplete = currentValue >= ch.target;
    return {
      ...ch,
      currentValue,
      progressPct,
      isComplete,
    };
  });

  const completedChallengesTotal = progressState.challenges.filter((c) => {
    if (c.completedAt) return true;
    if (c.weekKey === weekKey) {
      return (
        getChallengeMetricValue(c.metric, weekKeys, history, progressState) >= c.target
      );
    }
    return false;
  }).length;

  // Transparent XP calculation strictly from real recorded activity
  const totalXp =
    totalTasksCompleted * 15 +
    totalFocusMinutes * 2 +
    totalActiveDays * 20 +
    completedChallengesTotal * 40 +
    progressState.comebacksCount * 25;

  let currentLevel: (typeof XP_LEVELS)[number] = XP_LEVELS[0];
  let nextLevel: (typeof XP_LEVELS)[number] | null = XP_LEVELS[1];
  for (let i = 0; i < XP_LEVELS.length; i++) {
    if (totalXp >= XP_LEVELS[i].minXp) {
      currentLevel = XP_LEVELS[i];
      nextLevel = XP_LEVELS[i + 1] ?? null;
    }
  }
  const xpProgressPct = nextLevel
    ? Math.min(
        100,
        Math.round(
          ((totalXp - currentLevel.minXp) / Math.max(1, nextLevel.minXp - currentLevel.minXp)) * 100
        )
      )
    : 100;

  // Milestones (7, 30, 100 days)
  const bestCombinedStreak = Math.max(
    streakSummary.currentStreak,
    streakSummary.longestStreak,
    streakSummary.loginStreak,
    streakSummary.longestLoginStreak
  );

  const milestones = STREAK_MILESTONES.map((m) => ({
    days: m.days,
    title: m.title,
    summary: m.summary,
    streakReached: bestCombinedStreak >= m.days,
    activeDaysReached: totalActiveDays >= m.days,
    currentStreakProgress: Math.min(bestCombinedStreak, m.days),
    activeDaysProgress: Math.min(totalActiveDays, m.days),
  }));

  // Achievement badges
  const badgeStats: Record<string, { current: number; target: number }> = {
    'first-step': { current: Math.min(totalTasksCompleted, 1), target: 1 },
    'streak-7': { current: Math.min(Math.max(bestCombinedStreak, totalActiveDays), 7), target: 7 },
    'streak-30': { current: Math.min(Math.max(bestCombinedStreak, totalActiveDays), 30), target: 30 },
    'streak-100': {
      current: Math.min(Math.max(bestCombinedStreak, totalActiveDays), 100),
      target: 100,
    },
    'deep-focus-60': { current: Math.min(totalFocusMinutes, 60), target: 60 },
    'flow-sessions-5': { current: Math.min(totalFocusSessions, 5), target: 5 },
    'comeback-spark': { current: Math.min(progressState.comebacksCount, 1), target: 1 },
    'balanced-week': { current: Math.min(weekCategories.size, 3), target: 3 },
    challenger: { current: Math.min(completedChallengesTotal, 1), target: 1 },
  };

  const badges: ComputedBadge[] = BADGE_DEFINITIONS.map((def) => {
    const stat = badgeStats[def.id] || { current: 0, target: 1 };
    const unlockedAt = progressState.unlockedBadges[def.id];
    const unlocked = Boolean(unlockedAt) || stat.current >= stat.target;
    return {
      ...def,
      unlocked,
      unlockedAt,
      progressCurrent: stat.current,
      progressTarget: stat.target,
    };
  });

  const comeback = computeComebackStatus(history, streakSummary);
  const heatmapColumns = buildActivityHeatmap(history, settings, 20);

  return {
    streakSummary,
    weekKey,
    xp: {
      totalXp,
      level: currentLevel.level,
      levelTitle: currentLevel.title,
      nextLevelTitle: nextLevel ? nextLevel.title : null,
      currentLevelXp: currentLevel.minXp,
      nextLevelXp: nextLevel ? nextLevel.minXp : null,
      progressPct: xpProgressPct,
    },
    milestones,
    comeback,
    weeklyRetro: {
      weekKey,
      recordedAt: Date.now(),
      tasksCompleted: weekTasksCompleted,
      carriedForward,
      completionRate,
      mostProductiveDay,
      totalFocusMinutes: weekFocusMinutes,
      activeDaysThisWeek,
      sessionsThisWeek,
    },
    heatmapColumns,
    badges,
    challenges: computedChallenges,
    records: {
      totalTasksCompleted,
      totalFocusMinutes,
      totalFocusSessions,
      totalActiveDays,
      longestStreak: bestCombinedStreak,
      bestSingleDayTasks,
      bestSingleDayTasksDate,
      bestSingleDayFocus,
      bestSingleDayFocusDate,
      comebacksCount: progressState.comebacksCount,
    },
  };
}
