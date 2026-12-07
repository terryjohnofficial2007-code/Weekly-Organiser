import type { Activity, CategoryKey, DayName, StreakMode, StreakSettings } from '../types/planner';

export const DAYS: DayName[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export const DEFAULT_SAMURAI_AVATAR =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 512 512'><circle cx='256' cy='256' r='256' fill='%230f172a'/><circle cx='256' cy='256' r='216' fill='%23991b1b'/><path d='M84 202 L256 88 L428 202 L256 162 Z' fill='%231e293b'/><circle cx='256' cy='280' r='88' fill='%23f1f5f9'/><rect x='190' y='258' width='132' height='16' rx='8' fill='%230f172a'/><path d='M256 320 L240 430 L272 430 Z' fill='%23dc2626'/></svg>";

export interface CategoryMeta {
  key: CategoryKey;
  name: string;
  shortLabel: string;
  dotColor: string;
  cardTone: string;
  badgeTone: string;
}

export const CATEGORIES: Record<CategoryKey, CategoryMeta> = {
  Work: {
    key: 'Work',
    name: 'Work / Job',
    shortLabel: 'Work',
    dotColor: 'bg-sky-500',
    cardTone:
      'bg-sky-50/70 border-sky-200/80 text-slate-900 dark:bg-sky-950/45 dark:border-sky-400/60 dark:text-white',
    badgeTone: 'text-sky-700 dark:text-sky-300',
  },
  Study: {
    key: 'Study',
    name: 'Study / Code',
    shortLabel: 'Study',
    dotColor: 'bg-indigo-500',
    cardTone:
      'bg-indigo-50/70 border-indigo-200/80 text-slate-900 dark:bg-indigo-950/45 dark:border-indigo-400/55 dark:text-white',
    badgeTone: 'text-indigo-700 dark:text-indigo-300',
  },
  Personal: {
    key: 'Personal',
    name: 'Personal',
    shortLabel: 'Personal',
    dotColor: 'bg-violet-500',
    cardTone:
      'bg-violet-50/70 border-violet-200/80 text-slate-900 dark:bg-violet-950/45 dark:border-violet-400/55 dark:text-white',
    badgeTone: 'text-violet-700 dark:text-violet-300',
  },
  Fitness: {
    key: 'Fitness',
    name: 'Fitness / Health',
    shortLabel: 'Fitness',
    dotColor: 'bg-emerald-500',
    cardTone:
      'bg-emerald-50/70 border-emerald-200/80 text-slate-900 dark:bg-emerald-950/45 dark:border-emerald-400/55 dark:text-white',
    badgeTone: 'text-emerald-700 dark:text-emerald-300',
  },
  General: {
    key: 'General',
    name: 'General',
    shortLabel: 'General',
    dotColor: 'bg-amber-500',
    cardTone:
      'bg-amber-50/70 border-amber-200/80 text-slate-900 dark:bg-amber-950/45 dark:border-amber-400/55 dark:text-white',
    badgeTone: 'text-amber-700 dark:text-amber-300',
  },
};

export const TIMER_PRESETS = [5, 15, 25, 45, 60];

export const STREAK_MODES: Array<{
  id: StreakMode;
  label: string;
  summary: string;
}> = [
  {
    id: 'daily',
    label: 'Daily Momentum',
    summary: 'Complete at least 1 task per day to keep your chain alive.',
  },
  {
    id: 'quota',
    label: 'Target Quota',
    summary: 'Hit your daily task quota and track weekly completion volume.',
  },
  {
    id: 'focus',
    label: 'Focus Time',
    summary: 'Complete timed focus sessions to reach your daily minute goal.',
  },
  {
    id: 'category',
    label: 'Category Mastery',
    summary: 'Track independent streaks across Work, Study, Fitness, and Personal.',
  },
];

export const DEFAULT_STREAK_SETTINGS: StreakSettings = {
  mode: 'daily',
  dailyTaskTarget: 2,
  weeklyTaskTarget: 10,
  dailyFocusTarget: 15,
  protectWeekends: false,
  shieldsRemaining: 1,
  shieldsEarnedTotal: 1,
  frozenDates: [],
};

export const DEFAULT_ACTIVITIES: Activity[] = [
  {
    id: 'seed-1',
    title: 'Code Planner Feature',
    day: 'Monday',
    category: 'Study',
    startTime: '21:30',
    endTime: '21:35',
    durationMinutes: 5,
    completed: false,
    recurring: false,
    notes: 'Interactive countdown timer setup',
    createdAt: 1735689600001,
  },
  {
    id: 'seed-2',
    title: 'Team Sync Meeting',
    day: 'Tuesday',
    category: 'Work',
    startTime: '10:00',
    endTime: '10:30',
    durationMinutes: 30,
    completed: false,
    recurring: true,
    notes: 'Project milestone review',
    createdAt: 1735689600002,
  },
  {
    id: 'seed-3',
    title: 'Gym Legs Workout',
    day: 'Wednesday',
    category: 'Fitness',
    startTime: '17:00',
    endTime: '18:00',
    durationMinutes: 60,
    completed: false,
    recurring: true,
    notes: 'Focus on squats and calves',
    createdAt: 1735689600003,
  },
];

export const STORAGE_KEYS = {
  title: 'planner_app_title',
  avatar: 'planner_app_avatar',
  activities: 'planner_activities',
  theme: 'planner_theme',
  viewMode: 'planner_view_mode',
  streakHistory: 'planner_streak_history',
  streakSettings: 'planner_streak_settings',
  progressState: 'planner_progress_state',
} as const;

export const DEFAULT_PROGRESS_STATE = {
  focusSessions: [],
  weeklySnapshots: [],
  challenges: [],
  unlockedBadges: {},
  hallEntries: [],
  comebacksCount: 0,
};

export const STREAK_MILESTONES = [
  { days: 7, title: '7-Day Kindling', summary: 'One full week of showing up consistently.' },
  { days: 30, title: '30-Day Rhythm', summary: 'A full month of steady daily momentum.' },
  { days: 100, title: '100-Day Century', summary: 'Long-term mastery built one calm day at a time.' },
] as const;

export const XP_LEVELS = [
  { level: 1, title: 'First Spark', minXp: 0 },
  { level: 2, title: 'Quiet Builder', minXp: 120 },
  { level: 3, title: 'Steady Hand', minXp: 300 },
  { level: 4, title: 'Deep Worker', minXp: 560 },
  { level: 5, title: 'Rhythm Keeper', minXp: 900 },
  { level: 6, title: 'Flow Architect', minXp: 1350 },
  { level: 7, title: 'Time Craftsman', minXp: 1900 },
  { level: 8, title: 'Century Pacer', minXp: 2600 },
] as const;

export interface BadgeDefinition {
  id: string;
  title: string;
  description: string;
  category: 'streak' | 'focus' | 'consistency' | 'comeback';
}

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    id: 'first-step',
    title: 'First Step',
    description: 'Complete your first planned task.',
    category: 'consistency',
  },
  {
    id: 'streak-7',
    title: 'Week Kindled',
    description: 'Reach 7 days on your streak or 7 total active days.',
    category: 'streak',
  },
  {
    id: 'streak-30',
    title: 'Monthly Rhythm',
    description: 'Reach a 30-day streak or 30 active days.',
    category: 'streak',
  },
  {
    id: 'streak-100',
    title: 'Century Milestone',
    description: 'Reach 100 streak days or 100 active days.',
    category: 'streak',
  },
  {
    id: 'deep-focus-60',
    title: 'Hour of Focus',
    description: 'Log 60+ total minutes in timed focus sessions.',
    category: 'focus',
  },
  {
    id: 'flow-sessions-5',
    title: 'Flow Rhythm',
    description: 'Complete 5 timed focus sessions.',
    category: 'focus',
  },
  {
    id: 'comeback-spark',
    title: 'Comeback Spark',
    description: 'Return after missing 2 or more days and finish a task or focus session.',
    category: 'comeback',
  },
  {
    id: 'balanced-week',
    title: 'Balanced Week',
    description: 'Complete tasks across at least 3 different categories in a week.',
    category: 'consistency',
  },
  {
    id: 'challenger',
    title: 'Challenge Finisher',
    description: 'Complete an optional weekly productivity challenge.',
    category: 'consistency',
  },
];

export const CHALLENGE_TEMPLATES = [
  {
    templateId: 'steady-start',
    title: 'Steady Week (5 Tasks)',
    description: 'Complete 5 tasks across the week at your own pace.',
    metric: 'tasks' as const,
    target: 5,
  },
  {
    templateId: 'deep-focus-90',
    title: '90 Minutes of Deep Focus',
    description: 'Accumulate 90 minutes across Focus or task timers this week.',
    metric: 'focusMinutes' as const,
    target: 90,
  },
  {
    templateId: 'pomodoro-3',
    title: 'Three Focus Sessions',
    description: 'Finish 3 dedicated focus sessions linked to your work.',
    metric: 'focusSessions' as const,
    target: 3,
  },
  {
    templateId: 'active-4-days',
    title: 'Four Active Days',
    description: 'Check in and make meaningful progress on 4 separate days.',
    metric: 'activeDays' as const,
    target: 4,
  },
  {
    templateId: 'balanced-3-cats',
    title: 'Balanced Life (3 Categories)',
    description: 'Complete tasks in at least 3 different categories this week.',
    metric: 'categories' as const,
    target: 3,
  },
] as const;
