export type DayName =
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday'
  | 'Sunday';

export type CategoryKey = 'Work' | 'Study' | 'Personal' | 'Fitness' | 'General';

export type ViewMode = 'grid' | 'list' | 'today';

export type ThemeMode = 'light' | 'dark' | 'system';

export type StreakMode = 'daily' | 'quota' | 'focus' | 'category';

export interface SubtaskItem {
  id: string;
  text: string;
  done: boolean;
}

export interface Activity {
  id: string;
  title: string;
  day: DayName;
  category: CategoryKey;
  startTime?: string;
  endTime?: string;
  /** Optional explicit duration in minutes when start/end times are omitted */
  durationMinutes?: number;
  notes?: string;
  subtasks?: SubtaskItem[];
  completed: boolean;
  recurring?: boolean;
  createdAt?: number;
}

export interface TimerEntry {
  running: boolean;
  /** Target total seconds for this timer */
  targetSeconds: number;
  /** Seconds remaining when paused or stopped */
  remainingSeconds: number;
  /** Epoch ms when the running timer will reach 0; prevents background-tab drift */
  endsAt: number | null;
  alarmActive: boolean;
}

export interface DailyCompletionRecord {
  visited?: boolean;
  completedCount: number;
  focusMinutes: number;
  categoryCounts: Partial<Record<CategoryKey, number>>;
}

export interface StreakSettings {
  mode: StreakMode;
  dailyTaskTarget: number;
  weeklyTaskTarget: number;
  dailyFocusTarget: number;
  protectWeekends: boolean;
  shieldsRemaining: number;
  shieldsEarnedTotal: number;
  frozenDates: string[];
}

export type AppDestination = 'home' | 'progress' | 'focus' | 'challenges';

export type PomodoroPreset = '25-5' | '50-10' | 'custom';

export type FocusPhase = 'focus' | 'break';

export interface FocusSessionRecord {
  id: string;
  dateKey: string;
  completedAt: number;
  minutes: number;
  preset: PomodoroPreset;
  taskId?: string;
  taskTitle?: string;
  category?: CategoryKey;
}

export interface PomodoroState {
  preset: PomodoroPreset;
  focusMinutes: number;
  breakMinutes: number;
  phase: FocusPhase;
  running: boolean;
  remainingSeconds: number;
  targetSeconds: number;
  endsAt: number | null;
  alarmActive: boolean;
  linkedTaskId: string | null;
}

export interface WeeklyRetroSnapshot {
  weekKey: string;
  recordedAt: number;
  tasksCompleted: number;
  carriedForward: number;
  completionRate: number;
  mostProductiveDay: string;
  totalFocusMinutes: number;
}

export type ChallengeMetric = 'tasks' | 'focusMinutes' | 'focusSessions' | 'activeDays' | 'categories';

export interface WeeklyChallengeItem {
  id: string;
  weekKey: string;
  title: string;
  description: string;
  metric: ChallengeMetric;
  target: number;
  active: boolean;
  isCustom?: boolean;
  completedAt?: number;
}

export interface HallEntry {
  id: string;
  title: string;
  detail: string;
  achievedAt: number;
  kind: 'badge' | 'milestone' | 'challenge' | 'comeback';
}

export interface ProgressState {
  focusSessions: FocusSessionRecord[];
  weeklySnapshots: WeeklyRetroSnapshot[];
  challenges: WeeklyChallengeItem[];
  unlockedBadges: Record<string, number>;
  hallEntries: HallEntry[];
  comebacksCount: number;
  lastComebackDateKey?: string;
}

export interface ToastItem {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'warning' | 'error';
  actionLabel?: string;
  onAction?: () => void;
}

export interface PlannerBackupPayload {
  version: number;
  exportedAt: string;
  title: string;
  avatar?: string;
  activities: Activity[];
  streakHistory: Record<string, DailyCompletionRecord>;
  streakSettings: StreakSettings;
  progressState?: ProgressState;
}
