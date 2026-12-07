import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { ActivityModal } from './components/ActivityModal';
import { ChallengesView } from './components/ChallengesView';
import { ConfirmModal } from './components/ConfirmModal';
import { DestinationNav } from './components/DestinationNav';
import { FocusView } from './components/FocusView';
import { Header } from './components/Header';
import { PlannerBoard } from './components/PlannerBoard';
import { ProgressView } from './components/ProgressView';
import { QuoteSplashPage } from './components/QuoteSplashPage';
import { StreakBanner } from './components/StreakBanner';
import { getFlameStageInfo } from './components/StreakFire';
import { ToastContainer } from './components/ToastContainer';
import { Toolbar } from './components/Toolbar';
import {
  playCompletionChime,
  playMilestoneChime,
  requestDesktopNotifications,
  sendTimerNotification,
  startAlarmAudio,
  stopAlarmAudio,
  stopAllAlarms,
  unlockAudioOnUserGesture,
} from './lib/audio';
import {
  DEFAULT_ACTIVITIES,
  DEFAULT_PROGRESS_STATE,
  DEFAULT_SAMURAI_AVATAR,
  DEFAULT_STREAK_SETTINGS,
  STORAGE_KEYS,
} from './lib/constants';
import {
  deleteActivityFromCloud,
  loadPreferencesFromCloud,
  saveActivityToCloud,
  savePreferencesToCloud,
  signInWithGooglePopup,
  signOutUser,
  subscribeAuthState,
  subscribePreferencesFromCloud,
  subscribeUserActivities,
  type CloudPreferencesPayload,
} from './lib/firebase';
import {
  computeUnifiedProgress,
  ensureCurrentWeekChallenges,
  getCurrentIsoWeekKey,
} from './lib/progressEngine';
import { pickNextOpeningQuote, type OpeningQuote } from './lib/quotes';
import {
  calculateDurationSeconds,
  formatTimeSeconds,
  getTodayDateKey,
  getTodayDayName,
  getYesterdayDateKey,
  parseQuickAddInput,
} from './lib/utils';
import type {
  Activity,
  AppDestination,
  CategoryKey,
  ChallengeMetric,
  DailyCompletionRecord,
  DayName,
  FocusPhase,
  FocusSessionRecord,
  HallEntry,
  PomodoroPreset,
  PomodoroState,
  ProgressState,
  StreakSettings,
  ThemeMode,
  TimerEntry,
  ToastItem,
  ViewMode,
  WeeklyChallengeItem,
} from './types/planner';

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const POMODORO_ALARM_KEY = '__pomodoro__';

function createInitialPomodoro(): PomodoroState {
  return {
    preset: '25-5',
    focusMinutes: 25,
    breakMinutes: 5,
    phase: 'focus',
    running: false,
    remainingSeconds: 25 * 60,
    targetSeconds: 25 * 60,
    endsAt: null,
    alarmActive: false,
    linkedTaskId: null,
  };
}

function mergeProgressStates(local: ProgressState, cloud?: ProgressState): ProgressState {
  if (!cloud) return local;

  const sessionMap = new Map<string, FocusSessionRecord>();
  for (const s of [...local.focusSessions, ...(cloud.focusSessions || [])]) {
    sessionMap.set(s.id, s);
  }

  const snapMap = new Map<string, ProgressState['weeklySnapshots'][number]>();
  for (const sn of [...local.weeklySnapshots, ...(cloud.weeklySnapshots || [])]) {
    snapMap.set(`${sn.weekKey}:${sn.recordedAt}`, sn);
  }

  const challengeMap = new Map<string, WeeklyChallengeItem>();
  for (const ch of [...local.challenges, ...(cloud.challenges || [])]) {
    const existing = challengeMap.get(ch.id);
    if (!existing) {
      challengeMap.set(ch.id, ch);
    } else {
      challengeMap.set(ch.id, {
        ...existing,
        ...ch,
        completedAt:
          existing.completedAt && ch.completedAt
            ? Math.min(existing.completedAt, ch.completedAt)
            : existing.completedAt || ch.completedAt,
      });
    }
  }

  const badgeMap: Record<string, number> = { ...local.unlockedBadges };
  for (const [bId, ts] of Object.entries(cloud.unlockedBadges || {})) {
    badgeMap[bId] = badgeMap[bId] ? Math.min(badgeMap[bId], ts) : ts;
  }

  const hallMap = new Map<string, HallEntry>();
  for (const h of [...local.hallEntries, ...(cloud.hallEntries || [])]) {
    hallMap.set(h.id, h);
  }

  return {
    focusSessions: Array.from(sessionMap.values()).sort((a, b) => a.completedAt - b.completedAt),
    weeklySnapshots: Array.from(snapMap.values()).sort((a, b) => a.recordedAt - b.recordedAt),
    challenges: ensureCurrentWeekChallenges(Array.from(challengeMap.values())),
    unlockedBadges: badgeMap,
    hallEntries: Array.from(hallMap.values()).sort((a, b) => a.achievedAt - b.achievedAt),
    comebacksCount: Math.max(local.comebacksCount, cloud.comebacksCount || 0),
    lastComebackDateKey:
      [local.lastComebackDateKey, cloud.lastComebackDateKey].filter(Boolean).sort().pop() ||
      undefined,
  };
}

export default function App() {
  // Primary Destination State
  const [destination, setDestination] = useState<AppDestination>('home');

  // Core App State
  const [title, setTitle] = useState<string>(
    () => localStorage.getItem(STORAGE_KEYS.title) || 'Weekly Planner Pro'
  );
  const [avatar, setAvatar] = useState<string>(
    () => localStorage.getItem(STORAGE_KEYS.avatar) || DEFAULT_SAMURAI_AVATAR
  );
  const [themeMode, setThemeMode] = useState<ThemeMode>(
    () => (localStorage.getItem(STORAGE_KEYS.theme) as ThemeMode) || 'system'
  );
  const [isDark, setIsDark] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(
    () => localStorage.getItem('planner_sound_enabled') !== 'false'
  );
  const [highlightLevelUp, setHighlightLevelUp] = useState<boolean>(false);

  const [activities, setActivities] = useState<Activity[]>(() =>
    readJsonStorage<Activity[]>(STORAGE_KEYS.activities, DEFAULT_ACTIVITIES)
  );
  const [viewMode, setViewMode] = useState<ViewMode>(
    () => (localStorage.getItem(STORAGE_KEYS.viewMode) as ViewMode) || 'grid'
  );
  const [categoryFilter, setCategoryFilter] = useState<CategoryKey | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Streak & Centralized Progress State
  const [streakHistory, setStreakHistory] = useState<Record<string, DailyCompletionRecord>>(() =>
    readJsonStorage<Record<string, DailyCompletionRecord>>(STORAGE_KEYS.streakHistory, {})
  );
  const [streakSettings, setStreakSettings] = useState<StreakSettings>(() => ({
    ...DEFAULT_STREAK_SETTINGS,
    ...readJsonStorage<Partial<StreakSettings>>(STORAGE_KEYS.streakSettings, {}),
  }));
  const [progressState, setProgressState] = useState<ProgressState>(() => {
    const stored = readJsonStorage<Partial<ProgressState>>(
      STORAGE_KEYS.progressState,
      DEFAULT_PROGRESS_STATE
    );
    const hydrated: ProgressState = {
      ...DEFAULT_PROGRESS_STATE,
      ...stored,
      focusSessions: stored.focusSessions || [],
      weeklySnapshots: stored.weeklySnapshots || [],
      challenges: ensureCurrentWeekChallenges(stored.challenges || []),
      unlockedBadges: stored.unlockedBadges || {},
      hallEntries: stored.hallEntries || [],
      comebacksCount: stored.comebacksCount || 0,
    };
    return hydrated;
  });

  // Opening Quote Splash State (rotates each time app is opened)
  const [showQuoteSplash, setShowQuoteSplash] = useState<boolean>(true);
  const [openingQuote, setOpeningQuote] = useState<OpeningQuote>(() => pickNextOpeningQuote());

  // Timers & Pomodoro State
  const [timers, setTimers] = useState<Record<string, TimerEntry>>({});
  const [pomodoro, setPomodoro] = useState<PomodoroState>(() => createInitialPomodoro());
  const activitiesRef = useRef(activities);
  activitiesRef.current = activities;
  const avatarRef = useRef(avatar);
  avatarRef.current = avatar;
  const pomodoroRef = useRef(pomodoro);
  pomodoroRef.current = pomodoro;

  // Auth / Cloud State
  const [user, setUser] = useState<User | null>(null);
  const [cloudError, setCloudError] = useState<string | null>(null);

  // Modals & Toasts
  const [activityModalOpen, setActivityModalOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [modalDefaultDay, setModalDefaultDay] = useState<DayName>(() => getTodayDayName());
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    danger?: boolean;
    onConfirm: () => void;
  } | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const addToast = useCallback(
    (
      message: string,
      tone: ToastItem['tone'] = 'info',
      action?: { label: string; onAction: () => void }
    ) => {
      const id = crypto.randomUUID();
      setToasts((prev) => [
        ...prev.slice(-3),
        {
          id,
          message,
          tone,
          actionLabel: action?.label,
          onAction: action?.onAction,
        },
      ]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 5500);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Theme application
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = themeMode === 'dark' || (themeMode === 'system' && media.matches);
      setIsDark(dark);
      document.documentElement.classList.toggle('dark', dark);
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [themeMode]);

  // Persist local storage automatically
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.title, title);
  }, [title]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.avatar, avatar);
  }, [avatar]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.theme, themeMode);
  }, [themeMode]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.viewMode, viewMode);
  }, [viewMode]);

  useEffect(() => {
    localStorage.setItem('planner_sound_enabled', String(soundEnabled));
  }, [soundEnabled]);

  useEffect(() => {
    if (!user) {
      localStorage.setItem(STORAGE_KEYS.activities, JSON.stringify(activities));
    }
  }, [activities, user]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.streakHistory, JSON.stringify(streakHistory));
  }, [streakHistory]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.streakSettings, JSON.stringify(streakSettings));
  }, [streakSettings]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.progressState, JSON.stringify(progressState));
  }, [progressState]);

  // Earn Streak Shields automatically for every 7 active days
  useEffect(() => {
    const activeDays = Object.values(streakHistory).filter(
      (r) => r.visited || r.completedCount > 0 || r.focusMinutes > 0
    ).length;
    const expectedTotal = 1 + Math.floor(activeDays / 7);
    if (expectedTotal > streakSettings.shieldsEarnedTotal) {
      const gained = expectedTotal - streakSettings.shieldsEarnedTotal;
      setStreakSettings((prev) => ({
        ...prev,
        shieldsEarnedTotal: expectedTotal,
        shieldsRemaining: prev.shieldsRemaining + gained,
      }));
      addToast(`Earned +${gained} Streak Shield for ${activeDays} active days.`, 'success');
    }
  }, [streakHistory, streakSettings.shieldsEarnedTotal, addToast]);

  // Firebase Auth & Firestore Sync
  useEffect(() => {
    let unsubActivities: (() => void) | null = null;
    let unsubPrefs: (() => void) | null = null;

    const applyCloudPrefs = (prefs: CloudPreferencesPayload) => {
      if (prefs.title) setTitle(prefs.title);
      if (prefs.avatar) setAvatar(prefs.avatar);
      if (prefs.theme) setThemeMode(prefs.theme);
      if (prefs.streakSettings) {
        setStreakSettings((prev) => ({ ...prev, ...prefs.streakSettings }));
      }
      if (prefs.streakHistory) {
        setStreakHistory((prev) => {
          const merged = { ...prev };
          for (const [k, rec] of Object.entries(prefs.streakHistory || {})) {
            const cur = merged[k];
            if (!cur) {
              merged[k] = rec;
            } else {
              merged[k] = {
                visited: Boolean(cur.visited || rec.visited),
                completedCount: Math.max(cur.completedCount, rec.completedCount),
                focusMinutes: Math.max(cur.focusMinutes, rec.focusMinutes),
                categoryCounts: { ...cur.categoryCounts, ...rec.categoryCounts },
              };
            }
          }
          return merged;
        });
      }
      if (prefs.progressState) {
        setProgressState((prev) => mergeProgressStates(prev, prefs.progressState));
      }
    };

    const unsubAuth = subscribeAuthState(async (nextUser) => {
      setUser(nextUser);
      setCloudError(null);
      if (unsubActivities) {
        unsubActivities();
        unsubActivities = null;
      }
      if (unsubPrefs) {
        unsubPrefs();
        unsubPrefs = null;
      }

      if (nextUser) {
        const localActivities = readJsonStorage<Activity[]>(
          STORAGE_KEYS.activities,
          DEFAULT_ACTIVITIES
        );
        unsubActivities = subscribeUserActivities(
          nextUser.uid,
          localActivities,
          (cloudList) => {
            setActivities(cloudList);
            setCloudError(null);
          },
          () => {
            setCloudError('Cloud sync blocked by Firestore rules');
          }
        );

        try {
          const prefs = await loadPreferencesFromCloud(nextUser.uid);
          if (prefs) {
            applyCloudPrefs(prefs);
          }
          // If the user already selected a custom picture locally before signing in, back it up now
          if (!prefs?.avatar && avatarRef.current && avatarRef.current !== DEFAULT_SAMURAI_AVATAR) {
            void savePreferencesToCloud(nextUser.uid, { avatar: avatarRef.current }).catch(
              () => {}
            );
          }
        } catch {
          // Preferences sync is optional if rules only allow activities
        }

        unsubPrefs = subscribePreferencesFromCloud(nextUser.uid, applyCloudPrefs);
      } else {
        setActivities(readJsonStorage<Activity[]>(STORAGE_KEYS.activities, DEFAULT_ACTIVITIES));
      }
    });

    return () => {
      unsubAuth();
      if (unsubActivities) unsubActivities();
      if (unsubPrefs) unsubPrefs();
      stopAllAlarms();
    };
  }, []);

  const syncPrefsToCloud = useCallback(
    (partial: {
      title?: string;
      avatar?: string;
      theme?: ThemeMode;
      streakSettings?: StreakSettings;
      streakHistory?: Record<string, DailyCompletionRecord>;
      progressState?: ProgressState;
    }) => {
      if (!user) return;
      void savePreferencesToCloud(user.uid, partial).catch(() => {});
    },
    [user]
  );

  const handleAvatarChange = useCallback(
    async (nextAvatar: string) => {
      setAvatar(nextAvatar);
      if (user) {
        try {
          await savePreferencesToCloud(user.uid, { avatar: nextAvatar });
          addToast('Profile picture updated and synced across devices.', 'success');
        } catch {
          addToast(
            'Profile picture saved locally, but cloud sync was blocked by Firestore rules.',
            'warning'
          );
        }
      } else {
        addToast('Profile picture updated locally. Sign in with Google to sync across devices.', 'info');
      }
    },
    [user, addToast]
  );

  // Record daily check-in automatically on app open & day rollover
  useEffect(() => {
    const recordVisit = () => {
      const todayKey = getTodayDateKey();
      setStreakHistory((prev) => {
        const cur = prev[todayKey];
        if (cur?.visited) return prev;
        const nextHistory: Record<string, DailyCompletionRecord> = {
          ...prev,
          [todayKey]: {
            visited: true,
            completedCount: cur?.completedCount ?? 0,
            focusMinutes: cur?.focusMinutes ?? 0,
            categoryCounts: cur?.categoryCounts ?? {},
          },
        };
        syncPrefsToCloud({ streakHistory: nextHistory });
        return nextHistory;
      });
    };

    recordVisit();
    const onFocus = () => recordVisit();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [syncPrefsToCloud]);

  // Record focus minutes & focus session into unified progress state
  const logFocusSession = useCallback(
    (opts: {
      minutes: number;
      preset: PomodoroPreset;
      taskId?: string;
      taskTitle?: string;
      category?: CategoryKey;
    }) => {
      const { minutes, preset, taskId, taskTitle, category } = opts;
      if (minutes <= 0) return;
      const todayKey = getTodayDateKey();

      setStreakHistory((prev) => {
        const current = prev[todayKey] || {
          visited: true,
          completedCount: 0,
          focusMinutes: 0,
          categoryCounts: {},
        };
        const nextCatCounts = { ...current.categoryCounts };
        if (category) {
          nextCatCounts[category] = Math.max(nextCatCounts[category] || 0, 1);
        }
        const nextHistory = {
          ...prev,
          [todayKey]: {
            visited: true,
            completedCount: current.completedCount,
            focusMinutes: current.focusMinutes + minutes,
            categoryCounts: nextCatCounts,
          },
        };
        syncPrefsToCloud({ streakHistory: nextHistory });
        return nextHistory;
      });

      const sessionRecord: FocusSessionRecord = {
        id: crypto.randomUUID(),
        dateKey: todayKey,
        completedAt: Date.now(),
        minutes,
        preset,
        taskId,
        taskTitle,
        category,
      };
      setProgressState((prev) => {
        const nextProgress: ProgressState = {
          ...prev,
          focusSessions: [...prev.focusSessions, sessionRecord],
        };
        syncPrefsToCloud({ progressState: nextProgress });
        return nextProgress;
      });
    },
    [syncPrefsToCloud]
  );

  // Accurate Timestamp-Based Task Timer Ticker (Zero background-tab drift)
  const hasRunningTimers = useMemo(
    () => Object.values(timers).some((t) => t.running),
    [timers]
  );

  useEffect(() => {
    if (!hasRunningTimers) return;

    const tick = () => {
      const now = Date.now();
      const finishedIds: Array<{
        id: string;
        minutes: number;
        title: string;
        category?: CategoryKey;
      }> = [];

      setTimers((prev) => {
        let changed = false;
        const next = { ...prev };

        for (const [id, entry] of Object.entries(prev)) {
          if (!entry.running || !entry.endsAt) continue;
          const remaining = Math.max(0, Math.ceil((entry.endsAt - now) / 1000));
          if (remaining !== entry.remainingSeconds || remaining === 0) {
            changed = true;
            if (remaining <= 0) {
              next[id] = {
                ...entry,
                running: false,
                remainingSeconds: 0,
                endsAt: null,
                alarmActive: true,
              };
              const act = activitiesRef.current.find((a) => a.id === id);
              finishedIds.push({
                id,
                minutes: Math.max(1, Math.round(entry.targetSeconds / 60)),
                title: act?.title || 'Task',
                category: act?.category,
              });
            } else {
              next[id] = {
                ...entry,
                remainingSeconds: remaining,
              };
            }
          }
        }
        return changed ? next : prev;
      });

      if (finishedIds.length > 0) {
        finishedIds.forEach(({ id, minutes, title: taskTitle, category }) => {
          startAlarmAudio(id);
          sendTimerNotification(taskTitle);
          logFocusSession({
            minutes,
            preset: 'custom',
            taskId: id,
            taskTitle,
            category,
          });
          addToast(`Time is up for "${taskTitle}" (+${minutes}m logged).`, 'warning', {
            label: 'Stop Alarm',
            onAction: () => {
              stopAlarmAudio(id);
              setTimers((curr) =>
                curr[id]
                  ? { ...curr, [id]: { ...curr[id], alarmActive: false } }
                  : curr
              );
            },
          });
        });
      }
    };

    const intervalId = window.setInterval(tick, 250);
    return () => window.clearInterval(intervalId);
  }, [hasRunningTimers, addToast, logFocusSession]);

  // Accurate Timestamp-Based Pomodoro Focus Ticker
  useEffect(() => {
    if (!pomodoro.running || !pomodoro.endsAt) return;

    const tickPomodoro = () => {
      const cur = pomodoroRef.current;
      if (!cur.running || !cur.endsAt) return;
      const remaining = Math.max(0, Math.ceil((cur.endsAt - Date.now()) / 1000));

      if (remaining <= 0) {
        const finishedPhase = cur.phase;
        const minutes = Math.max(1, Math.round(cur.targetSeconds / 60));
        const linked = cur.linkedTaskId
          ? activitiesRef.current.find((a) => a.id === cur.linkedTaskId)
          : undefined;

        setPomodoro((prev) => ({
          ...prev,
          running: false,
          remainingSeconds: 0,
          endsAt: null,
          alarmActive: true,
        }));

        startAlarmAudio(POMODORO_ALARM_KEY);

        if (finishedPhase === 'focus') {
          sendTimerNotification(linked?.title || 'Focus Session');
          logFocusSession({
            minutes,
            preset: cur.preset,
            taskId: linked?.id,
            taskTitle: linked?.title,
            category: linked?.category,
          });
          addToast(
            `Focus session complete (+${minutes}m logged). Ready for a ${cur.breakMinutes}m break.`,
            'success',
            {
              label: 'Start Break',
              onAction: () => {
                stopAlarmAudio(POMODORO_ALARM_KEY);
                const breakSec = cur.breakMinutes * 60;
                setPomodoro((prev) => ({
                  ...prev,
                  phase: 'break',
                  running: true,
                  targetSeconds: breakSec,
                  remainingSeconds: breakSec,
                  endsAt: Date.now() + breakSec * 1000,
                  alarmActive: false,
                }));
              },
            }
          );
        } else {
          sendTimerNotification('Break Complete');
          addToast('Break complete. Ready for another focus block.', 'info', {
            label: 'Stop Alarm',
            onAction: () => {
              stopAlarmAudio(POMODORO_ALARM_KEY);
              setPomodoro((prev) => ({ ...prev, alarmActive: false }));
            },
          });
        }
      } else if (remaining !== cur.remainingSeconds) {
        setPomodoro((prev) => ({ ...prev, remainingSeconds: remaining }));
      }
    };

    const intervalId = window.setInterval(tickPomodoro, 250);
    return () => window.clearInterval(intervalId);
  }, [pomodoro.running, pomodoro.endsAt, addToast, logFocusSession]);

  // Browser Tab Title Sync
  useEffect(() => {
    if (pomodoro.alarmActive) {
      document.title = `🔔 ${pomodoro.phase === 'focus' ? 'Focus complete' : 'Break complete'} — ${title}`;
      return;
    }
    if (pomodoro.running) {
      const label = pomodoro.phase === 'focus' ? 'Focus' : 'Break';
      document.title = `⏱ ${formatTimeSeconds(pomodoro.remainingSeconds)} · ${label} — ${title}`;
      return;
    }

    const alarmingEntry = Object.entries(timers).find(([, t]) => t.alarmActive);
    if (alarmingEntry) {
      const act = activities.find((a) => a.id === alarmingEntry[0]);
      document.title = `🔔 Time's up! · ${act?.title || 'Task'} — ${title}`;
      return;
    }

    const runningEntry = Object.entries(timers).find(([, t]) => t.running);
    if (runningEntry) {
      const act = activities.find((a) => a.id === runningEntry[0]);
      document.title = `⏱ ${formatTimeSeconds(runningEntry[1].remainingSeconds)} · ${
        act?.title || 'Task'
      } — ${title}`;
      return;
    }

    document.title = title;
  }, [timers, pomodoro, activities, title]);

  // Global keyboard shortcut: 'N' to open Add Task modal when not typing
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (activityModalOpen || confirmState) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'n' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setEditingActivity(null);
        setModalDefaultDay(getTodayDayName());
        setActivityModalOpen(true);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activityModalOpen, confirmState]);

  // Filtered activities
  const filteredActivities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activities.filter((act) => {
      if (categoryFilter !== 'ALL' && act.category !== categoryFilter) return false;
      if (q) {
        const hay = `${act.title} ${act.notes || ''} ${act.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activities, categoryFilter, searchQuery]);

  const completedCount = useMemo(
    () => activities.filter((a) => a.completed).length,
    [activities]
  );

  // Task CRUD Handlers
  const persistActivity = useCallback(
    async (activity: Activity) => {
      if (user) {
        try {
          await saveActivityToCloud(user.uid, activity);
        } catch {
          addToast('Could not save to cloud. Check Firestore permissions.', 'error');
        }
      }
    },
    [user, addToast]
  );

  const handleSaveTask = async (
    payload: Omit<Activity, 'id' | 'completed'> & { id?: string }
  ) => {
    const existing = payload.id ? activities.find((a) => a.id === payload.id) : null;
    const nextActivity: Activity = {
      id: payload.id || crypto.randomUUID(),
      title: payload.title,
      day: payload.day,
      category: payload.category,
      startTime: payload.startTime,
      endTime: payload.endTime,
      durationMinutes: payload.durationMinutes,
      recurring: payload.recurring,
      notes: payload.notes,
      subtasks: payload.subtasks,
      completed: existing ? existing.completed : false,
      createdAt: existing ? existing.createdAt : Date.now(),
    };

    setActivities((prev) => {
      const idx = prev.findIndex((a) => a.id === nextActivity.id);
      if (idx > -1) {
        const copy = [...prev];
        copy[idx] = nextActivity;
        return copy;
      }
      return [...prev, nextActivity];
    });

    // Reset timer target if duration changed
    setTimers((prev) => {
      if (!prev[nextActivity.id]) return prev;
      stopAlarmAudio(nextActivity.id);
      const next = { ...prev };
      delete next[nextActivity.id];
      return next;
    });

    setActivityModalOpen(false);
    setEditingActivity(null);
    await persistActivity(nextActivity);
  };

  const handleQuickAdd = async (day: DayName, rawTitle: string) => {
    const parsed = parseQuickAddInput(rawTitle);
    const newTask: Activity = {
      id: crypto.randomUUID(),
      title: parsed.title,
      day,
      category: parsed.category,
      startTime: parsed.startTime,
      endTime: parsed.endTime,
      durationMinutes: parsed.durationMinutes,
      completed: false,
      recurring: false,
      createdAt: Date.now(),
    };
    setActivities((prev) => [...prev, newTask]);
    await persistActivity(newTask);
    const timeNote = parsed.startTime
      ? ` at ${parsed.startTime}${parsed.endTime ? `–${parsed.endTime}` : ''}`
      : '';
    addToast(
      `Added "${parsed.title}" (${parsed.durationMinutes}m${timeNote}) to ${day}.`,
      'success'
    );
  };

  const handleDuplicate = async (act: Activity) => {
    const clone: Activity = {
      ...act,
      id: crypto.randomUUID(),
      title: `${act.title} (Copy)`,
      completed: false,
      createdAt: Date.now(),
    };
    setActivities((prev) => [...prev, clone]);
    await persistActivity(clone);
    addToast(`Duplicated "${act.title}".`, 'info');
  };

  const handleMoveToDay = async (activityId: string, targetDay: DayName) => {
    const target = activities.find((a) => a.id === activityId);
    if (!target || target.day === targetDay) return;
    const updated: Activity = { ...target, day: targetDay };
    setActivities((prev) => prev.map((a) => (a.id === activityId ? updated : a)));
    await persistActivity(updated);
    addToast(`Moved "${target.title}" to ${targetDay}.`, 'info');
  };

  const handleToggleSubtask = async (activityId: string, subtaskId: string) => {
    const target = activities.find((a) => a.id === activityId);
    if (!target || !target.subtasks) return;
    const updated: Activity = {
      ...target,
      subtasks: target.subtasks.map((s) => (s.id === subtaskId ? { ...s, done: !s.done } : s)),
    };
    setActivities((prev) => prev.map((a) => (a.id === activityId ? updated : a)));
    await persistActivity(updated);
  };

  const handleRolloverUnfinished = async (fromDay: DayName, toDay: DayName) => {
    const unfinished = activities.filter((a) => a.day === fromDay && !a.completed);
    if (unfinished.length === 0) return;
    const movedIds = new Set(unfinished.map((a) => a.id));
    const movedList: Activity[] = [];
    setActivities((prev) =>
      prev.map((a) => {
        if (!movedIds.has(a.id)) return a;
        const nextAct = { ...a, day: toDay };
        movedList.push(nextAct);
        return nextAct;
      })
    );
    if (user) {
      await Promise.all(movedList.map((act) => saveActivityToCloud(user.uid, act).catch(() => {})));
    }
    addToast(
      `Moved ${unfinished.length} unfinished ${
        unfinished.length === 1 ? 'task' : 'tasks'
      } from ${fromDay} to ${toDay}.`,
      'success'
    );
  };

  const handleToggleComplete = async (id: string) => {
    const target = activities.find((a) => a.id === id);
    if (!target) return;
    const nextCompleted = !target.completed;
    const updated: Activity = { ...target, completed: nextCompleted };

    let partialFocusMinutes = 0;

    if (nextCompleted) {
      stopAlarmAudio(id);
      const taskTimer = timers[id];
      if (taskTimer) {
        const currentRemaining =
          taskTimer.running && taskTimer.endsAt
            ? Math.max(0, Math.ceil((taskTimer.endsAt - Date.now()) / 1000))
            : taskTimer.remainingSeconds;
        const elapsedSec = Math.max(0, taskTimer.targetSeconds - currentRemaining);
        if (elapsedSec >= 60 && currentRemaining > 0) {
          partialFocusMinutes = Math.floor(elapsedSec / 60);
        }
        setTimers((prev) => {
          const cur = prev[id];
          if (!cur) return prev;
          return {
            ...prev,
            [id]: {
              ...cur,
              running: false,
              remainingSeconds: cur.targetSeconds,
              endsAt: null,
              alarmActive: false,
            },
          };
        });
      }

      // Also credit partial elapsed minutes if the Pomodoro timer is actively linked to this task
      const curPomodoro = pomodoroRef.current;
      if (
        curPomodoro.linkedTaskId === id &&
        curPomodoro.phase === 'focus' &&
        !curPomodoro.alarmActive
      ) {
        const pomRemaining =
          curPomodoro.running && curPomodoro.endsAt
            ? Math.max(0, Math.ceil((curPomodoro.endsAt - Date.now()) / 1000))
            : curPomodoro.remainingSeconds;
        const pomElapsedSec = Math.max(0, curPomodoro.targetSeconds - pomRemaining);
        if (pomElapsedSec >= 60 && pomRemaining > 0) {
          const pomMinutes = Math.floor(pomElapsedSec / 60);
          partialFocusMinutes += pomMinutes;
          const resetSec = curPomodoro.focusMinutes * 60;
          setPomodoro((prev) => ({
            ...prev,
            running: false,
            targetSeconds: resetSec,
            remainingSeconds: resetSec,
            endsAt: null,
          }));
        }
      }

      if (partialFocusMinutes > 0) {
        logFocusSession({
          minutes: partialFocusMinutes,
          preset: 'custom',
          taskId: target.id,
          taskTitle: target.title,
          category: target.category,
        });
        addToast(
          `Logged ${partialFocusMinutes}m focus time from completing "${target.title}".`,
          'success'
        );
      }
    }

    setActivities((prev) => prev.map((a) => (a.id === id ? updated : a)));

    // Update streak history for today
    const todayKey = getTodayDateKey();
    const prevTodayCompleted = streakHistory[todayKey]?.completedCount ?? 0;
    const hitDailyTarget =
      nextCompleted && prevTodayCompleted + 1 === streakSettings.dailyTaskTarget;

    setStreakHistory((prev) => {
      const current = prev[todayKey] || {
        visited: true,
        completedCount: 0,
        focusMinutes: 0,
        categoryCounts: {},
      };
      const delta = nextCompleted ? 1 : -1;
      const curCatCount = current.categoryCounts[target.category] || 0;
      const nextHistory: Record<string, DailyCompletionRecord> = {
        ...prev,
        [todayKey]: {
          visited: true,
          completedCount: Math.max(0, current.completedCount + delta),
          focusMinutes: current.focusMinutes,
          categoryCounts: {
            ...current.categoryCounts,
            [target.category]: Math.max(0, curCatCount + delta),
          },
        },
      };
      syncPrefsToCloud({ streakHistory: nextHistory });
      return nextHistory;
    });

    if (nextCompleted) {
      if (hitDailyTarget) {
        if (soundEnabled) playMilestoneChime();
        setHighlightLevelUp(true);
        window.setTimeout(() => setHighlightLevelUp(false), 3200);
        addToast(`Daily target reached (${streakSettings.dailyTaskTarget} tasks today)!`, 'success');
      } else if (soundEnabled) {
        playCompletionChime();
      }
    }

    await persistActivity(updated);
  };

  const handleDeleteRequest = (act: Activity) => {
    setConfirmState({
      title: 'Delete Task',
      description: `Are you sure you want to delete "${act.title}"? This cannot be undone.`,
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: async () => {
        setConfirmState(null);
        stopAlarmAudio(act.id);
        setTimers((prev) => {
          const next = { ...prev };
          delete next[act.id];
          return next;
        });
        setActivities((prev) => prev.filter((a) => a.id !== act.id));
        if (user) {
          try {
            await deleteActivityFromCloud(user.uid, act.id);
          } catch {
            addToast('Failed to delete task from cloud.', 'error');
          }
        }
        addToast(`Deleted "${act.title}".`, 'info');
      },
    });
  };

  const unifiedProgress = useMemo(
    () => computeUnifiedProgress(activities, streakHistory, streakSettings, progressState),
    [activities, streakHistory, streakSettings, progressState]
  );

  // Subtle highlight & chime when StreakFire levels up (e.g., Day 7 Kindled Fire)
  const prevFlameStageRef = useRef<number | null>(null);
  useEffect(() => {
    const stageInfo = getFlameStageInfo(unifiedProgress.streakSummary.loginStreak);
    if (prevFlameStageRef.current === null) {
      prevFlameStageRef.current = stageInfo.stage;
      return;
    }
    if (stageInfo.stage > prevFlameStageRef.current) {
      prevFlameStageRef.current = stageInfo.stage;
      if (soundEnabled) playMilestoneChime();
      setHighlightLevelUp(true);
      const timerId = window.setTimeout(() => setHighlightLevelUp(false), 3600);
      addToast(`Streak Fire upgraded: ${stageInfo.stageName}!`, 'success');
      return () => window.clearTimeout(timerId);
    }
    prevFlameStageRef.current = stageInfo.stage;
  }, [unifiedProgress.streakSummary.loginStreak, soundEnabled, addToast]);

  // Sync newly unlocked badges, 7/30/100d milestones, completed challenges, and comebacks into Hall of Progress
  useEffect(() => {
    const todayKey = getTodayDateKey();
    const now = Date.now();
    let changed = false;

    const nextUnlocked = { ...progressState.unlockedBadges };
    const nextHall = [...progressState.hallEntries];
    const existingHallIds = new Set(nextHall.map((h) => h.id));

    for (const badge of unifiedProgress.badges) {
      if (badge.unlocked && !nextUnlocked[badge.id]) {
        nextUnlocked[badge.id] = now;
        changed = true;
      }
      const hallId = `badge-${badge.id}`;
      if (badge.unlocked && !existingHallIds.has(hallId)) {
        nextHall.push({
          id: hallId,
          title: `Badge: ${badge.title}`,
          detail: badge.description,
          achievedAt: nextUnlocked[badge.id] || now,
          kind: 'badge',
        });
        existingHallIds.add(hallId);
        changed = true;
      }
    }

    for (const ms of unifiedProgress.milestones) {
      const reached = ms.streakReached || ms.activeDaysReached;
      const hallId = `milestone-${ms.days}`;
      if (reached && !existingHallIds.has(hallId)) {
        nextHall.push({
          id: hallId,
          title: ms.title,
          detail: ms.summary,
          achievedAt: now,
          kind: 'milestone',
        });
        existingHallIds.add(hallId);
        changed = true;
      }
    }

    const updatedChallenges = progressState.challenges.map((ch) => {
      const live = unifiedProgress.challenges.find((c) => c.id === ch.id);
      if (live && live.isComplete && !ch.completedAt) {
        changed = true;
        const hallId = `challenge-${ch.id}`;
        if (!existingHallIds.has(hallId)) {
          nextHall.push({
            id: hallId,
            title: `Challenge: ${ch.title}`,
            detail: `Completed during ${ch.weekKey}`,
            achievedAt: now,
            kind: 'challenge',
          });
          existingHallIds.add(hallId);
        }
        return { ...ch, completedAt: now };
      }
      return ch;
    });

    let nextComebacks = progressState.comebacksCount;
    let nextComebackKey = progressState.lastComebackDateKey;
    if (
      unifiedProgress.comeback.hasReturnedToday &&
      progressState.lastComebackDateKey !== todayKey
    ) {
      nextComebacks += 1;
      nextComebackKey = todayKey;
      const hallId = `comeback-${todayKey}`;
      if (!existingHallIds.has(hallId)) {
        nextHall.push({
          id: hallId,
          title: 'Comeback Spark',
          detail: 'Returned and completed work after time away.',
          achievedAt: now,
          kind: 'comeback',
        });
        existingHallIds.add(hallId);
      }
      changed = true;
    }

    if (!changed) return;

    const nextProgress: ProgressState = {
      ...progressState,
      unlockedBadges: nextUnlocked,
      hallEntries: nextHall,
      challenges: updatedChallenges,
      comebacksCount: nextComebacks,
      lastComebackDateKey: nextComebackKey,
    };
    setProgressState(nextProgress);
    syncPrefsToCloud({ progressState: nextProgress });
  }, [unifiedProgress, progressState, syncPrefsToCloud]);

  const handleStartNewWeek = () => {
    setConfirmState({
      title: 'Start a New Week',
      description:
        'This week’s retrospective will be archived to your Hall of Progress, recurring tasks will reset to unchecked, and completed one-off tasks will be cleared.',
      confirmLabel: 'Reset Week',
      onConfirm: async () => {
        setConfirmState(null);
        const kept: Activity[] = [];
        const removedIds: string[] = [];
        const resetRecurring: Activity[] = [];

        for (const act of activities) {
          if (act.completed && !act.recurring) {
            removedIds.push(act.id);
          } else if (act.completed && act.recurring) {
            const reset = { ...act, completed: false };
            kept.push(reset);
            resetRecurring.push(reset);
          } else {
            kept.push(act);
          }
        }

        const snapshot = {
          weekKey: unifiedProgress.weeklyRetro.weekKey,
          recordedAt: Date.now(),
          tasksCompleted: unifiedProgress.weeklyRetro.tasksCompleted,
          carriedForward: unifiedProgress.weeklyRetro.carriedForward,
          completionRate: unifiedProgress.weeklyRetro.completionRate,
          mostProductiveDay: unifiedProgress.weeklyRetro.mostProductiveDay,
          totalFocusMinutes: unifiedProgress.weeklyRetro.totalFocusMinutes,
        };

        setProgressState((prev) => {
          const nextProgress: ProgressState = {
            ...prev,
            weeklySnapshots: [...prev.weeklySnapshots, snapshot],
          };
          syncPrefsToCloud({ progressState: nextProgress });
          return nextProgress;
        });

        setActivities(kept);
        if (user) {
          await Promise.all([
            ...removedIds.map((id) => deleteActivityFromCloud(user.uid, id).catch(() => {})),
            ...resetRecurring.map((act) => saveActivityToCloud(user.uid, act).catch(() => {})),
          ]);
        }
        addToast(
          `Archived week & started fresh (${removedIds.length} cleared, ${resetRecurring.length} recurring reset).`,
          'success'
        );
      },
    });
  };

  // Timer Actions
  const handleStartTimer = (id: string) => {
    unlockAudioOnUserGesture();
    requestDesktopNotifications();

    const act = activities.find((a) => a.id === id);
    const defaultTarget = calculateDurationSeconds(
      act?.startTime,
      act?.endTime,
      act?.durationMinutes
    );

    setTimers((prev) => {
      const existing = prev[id];
      const baseRemaining =
        existing && existing.remainingSeconds > 0 ? existing.remainingSeconds : defaultTarget;
      const targetSeconds = existing ? existing.targetSeconds : defaultTarget;

      return {
        ...prev,
        [id]: {
          running: true,
          targetSeconds,
          remainingSeconds: baseRemaining,
          endsAt: Date.now() + baseRemaining * 1000,
          alarmActive: false,
        },
      };
    });
  };

  const handlePauseTimer = (id: string) => {
    setTimers((prev) => {
      const cur = prev[id];
      if (!cur || !cur.running) return prev;
      const remaining = cur.endsAt
        ? Math.max(0, Math.ceil((cur.endsAt - Date.now()) / 1000))
        : cur.remainingSeconds;
      return {
        ...prev,
        [id]: {
          ...cur,
          running: false,
          remainingSeconds: remaining,
          endsAt: null,
        },
      };
    });
  };

  const handleResetTimer = (id: string) => {
    stopAlarmAudio(id);
    const act = activities.find((a) => a.id === id);
    const targetSec = calculateDurationSeconds(
      act?.startTime,
      act?.endTime,
      act?.durationMinutes
    );
    setTimers((prev) => ({
      ...prev,
      [id]: {
        running: false,
        targetSeconds: targetSec,
        remainingSeconds: targetSec,
        endsAt: null,
        alarmActive: false,
      },
    }));
  };

  const handleStopAlarm = (id: string) => {
    stopAlarmAudio(id);
    setTimers((prev) => {
      const cur = prev[id];
      if (!cur) return prev;
      return { ...prev, [id]: { ...cur, alarmActive: false } };
    });
  };

  const handleExtendTimer = (id: string, extraMinutes: number) => {
    stopAlarmAudio(id);
    unlockAudioOnUserGesture();
    const extraSec = extraMinutes * 60;
    setTimers((prev) => {
      const cur = prev[id];
      return {
        ...prev,
        [id]: {
          running: true,
          targetSeconds: (cur?.targetSeconds || 0) + extraSec,
          remainingSeconds: extraSec,
          endsAt: Date.now() + extraSec * 1000,
          alarmActive: false,
        },
      };
    });
  };

  const handleStartBreakFromTask = (taskId: string, breakMinutes: number) => {
    stopAlarmAudio(taskId);
    stopAlarmAudio(POMODORO_ALARM_KEY);
    unlockAudioOnUserGesture();
    requestDesktopNotifications();
    const act = activities.find((a) => a.id === taskId);
    const defaultTarget = calculateDurationSeconds(
      act?.startTime,
      act?.endTime,
      act?.durationMinutes
    );

    setTimers((prev) => ({
      ...prev,
      [taskId]: {
        running: false,
        targetSeconds: prev[taskId]?.targetSeconds || defaultTarget,
        remainingSeconds: prev[taskId]?.targetSeconds || defaultTarget,
        endsAt: null,
        alarmActive: false,
      },
    }));

    const breakSec = breakMinutes * 60;
    setPomodoro((prev) => ({
      ...prev,
      phase: 'break',
      breakMinutes,
      running: true,
      targetSeconds: breakSec,
      remainingSeconds: breakSec,
      endsAt: Date.now() + breakSec * 1000,
      alarmActive: false,
      linkedTaskId: taskId,
    }));
    setDestination('focus');
    addToast(`Started ${breakMinutes}m Pomodoro break.`, 'info');
  };

  // Streak Settings & Shield Handlers
  const handleUpdateStreakSettings = (partial: Partial<StreakSettings>) => {
    setStreakSettings((prev) => {
      const next = { ...prev, ...partial };
      syncPrefsToCloud({ streakSettings: next });
      return next;
    });
  };

  const handleFreezeYesterday = () => {
    if (streakSettings.shieldsRemaining <= 0) return;
    const yesterdayKey = getYesterdayDateKey();
    setStreakSettings((prev) => {
      if (prev.shieldsRemaining <= 0 || prev.frozenDates.includes(yesterdayKey)) return prev;
      const next: StreakSettings = {
        ...prev,
        shieldsRemaining: prev.shieldsRemaining - 1,
        frozenDates: [...prev.frozenDates, yesterdayKey],
      };
      syncPrefsToCloud({ streakSettings: next });
      return next;
    });
    addToast('Used 1 Streak Shield to protect yesterday.', 'success');
  };

  // Auth Handlers
  const handleGoogleLogin = async () => {
    try {
      await signInWithGooglePopup();
      addToast('Signed in with Google. Cloud sync is active.', 'success');
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/unauthorized-domain') {
        addToast(
          `Add "${window.location.hostname}" to Firebase Console → Authentication → Settings → Authorized domains.`,
          'warning'
        );
      } else if (code === 'auth/operation-not-allowed') {
        addToast(
          'Enable Google sign-in in Firebase Console → Authentication → Sign-in method.',
          'warning'
        );
      } else if (
        code !== 'auth/popup-closed-by-user' &&
        code !== 'auth/cancelled-popup-request'
      ) {
        addToast('Google sign-in failed. Continuing in local storage mode.', 'error');
      }
    }
  };

  const handleLogout = async () => {
    await signOutUser();
    addToast('Signed out. Switched to local storage.', 'info');
  };

  // Pomodoro Handlers
  const handleSelectPomodoroPreset = (preset: PomodoroPreset) => {
    stopAlarmAudio(POMODORO_ALARM_KEY);
    const focusMin = preset === '25-5' ? 25 : preset === '50-10' ? 50 : pomodoro.focusMinutes;
    const breakMin = preset === '25-5' ? 5 : preset === '50-10' ? 10 : pomodoro.breakMinutes;
    setPomodoro((prev) => {
      const targetSec = (prev.phase === 'focus' ? focusMin : breakMin) * 60;
      return {
        ...prev,
        preset,
        focusMinutes: focusMin,
        breakMinutes: breakMin,
        running: false,
        targetSeconds: targetSec,
        remainingSeconds: targetSec,
        endsAt: null,
        alarmActive: false,
      };
    });
  };

  const handleUpdateCustomPomodoro = (focusMinutes: number, breakMinutes: number) => {
    stopAlarmAudio(POMODORO_ALARM_KEY);
    setPomodoro((prev) => {
      const targetSec = (prev.phase === 'focus' ? focusMinutes : breakMinutes) * 60;
      return {
        ...prev,
        preset: 'custom',
        focusMinutes,
        breakMinutes,
        running: false,
        targetSeconds: targetSec,
        remainingSeconds: targetSec,
        endsAt: null,
        alarmActive: false,
      };
    });
  };

  const handleSelectPomodoroPhase = (phase: FocusPhase) => {
    stopAlarmAudio(POMODORO_ALARM_KEY);
    setPomodoro((prev) => {
      const targetSec = (phase === 'focus' ? prev.focusMinutes : prev.breakMinutes) * 60;
      return {
        ...prev,
        phase,
        running: false,
        targetSeconds: targetSec,
        remainingSeconds: targetSec,
        endsAt: null,
        alarmActive: false,
      };
    });
  };

  const handleStartPomodoro = () => {
    unlockAudioOnUserGesture();
    requestDesktopNotifications();
    stopAlarmAudio(POMODORO_ALARM_KEY);
    setPomodoro((prev) => {
      const baseRem = prev.remainingSeconds > 0 ? prev.remainingSeconds : prev.targetSeconds;
      return {
        ...prev,
        running: true,
        remainingSeconds: baseRem,
        endsAt: Date.now() + baseRem * 1000,
        alarmActive: false,
      };
    });
  };

  const handlePausePomodoro = () => {
    setPomodoro((prev) => {
      if (!prev.running) return prev;
      const rem = prev.endsAt
        ? Math.max(0, Math.ceil((prev.endsAt - Date.now()) / 1000))
        : prev.remainingSeconds;
      return { ...prev, running: false, remainingSeconds: rem, endsAt: null };
    });
  };

  const handleResetPomodoro = () => {
    stopAlarmAudio(POMODORO_ALARM_KEY);
    setPomodoro((prev) => {
      const targetSec = (prev.phase === 'focus' ? prev.focusMinutes : prev.breakMinutes) * 60;
      return {
        ...prev,
        running: false,
        targetSeconds: targetSec,
        remainingSeconds: targetSec,
        endsAt: null,
        alarmActive: false,
      };
    });
  };

  const handleSkipPomodoroPhase = () => {
    stopAlarmAudio(POMODORO_ALARM_KEY);
    setPomodoro((prev) => {
      const nextPhase: FocusPhase = prev.phase === 'focus' ? 'break' : 'focus';
      const targetSec = (nextPhase === 'focus' ? prev.focusMinutes : prev.breakMinutes) * 60;
      return {
        ...prev,
        phase: nextPhase,
        running: false,
        targetSeconds: targetSec,
        remainingSeconds: targetSec,
        endsAt: null,
        alarmActive: false,
      };
    });
  };

  const handleStopPomodoroAlarm = () => {
    stopAlarmAudio(POMODORO_ALARM_KEY);
    setPomodoro((prev) => ({ ...prev, alarmActive: false }));
  };

  const handleCompletePomodoroEarly = () => {
    const cur = pomodoroRef.current;
    if (cur.phase !== 'focus') return;
    const elapsedMin = Math.floor(Math.max(0, cur.targetSeconds - cur.remainingSeconds) / 60);
    if (elapsedMin < 1) return;
    const linked = cur.linkedTaskId ? activities.find((a) => a.id === cur.linkedTaskId) : undefined;
    logFocusSession({
      minutes: elapsedMin,
      preset: cur.preset,
      taskId: linked?.id,
      taskTitle: linked?.title,
      category: linked?.category,
    });
    stopAlarmAudio(POMODORO_ALARM_KEY);
    const resetSec = cur.focusMinutes * 60;
    setPomodoro((prev) => ({
      ...prev,
      running: false,
      targetSeconds: resetSec,
      remainingSeconds: resetSec,
      endsAt: null,
      alarmActive: false,
    }));
    addToast(`Logged ${elapsedMin}m focus session.`, 'success');
  };

  const handleOpenFocusForTask = (taskId: string) => {
    setPomodoro((prev) => ({ ...prev, linkedTaskId: taskId }));
    setDestination('focus');
  };

  // Weekly Challenge Handlers
  const handleToggleChallenge = (challengeId: string) => {
    setProgressState((prev) => {
      const seeded = ensureCurrentWeekChallenges(prev.challenges);
      const nextChallenges = seeded.map((c) =>
        c.id === challengeId ? { ...c, active: !c.active } : c
      );
      const nextProgress: ProgressState = { ...prev, challenges: nextChallenges };
      syncPrefsToCloud({ progressState: nextProgress });
      return nextProgress;
    });
  };

  const handleAddCustomChallenge = (payload: {
    title: string;
    metric: ChallengeMetric;
    target: number;
  }) => {
    const weekKey = getCurrentIsoWeekKey();
    const newItem: WeeklyChallengeItem = {
      id: `${weekKey}-custom-${crypto.randomUUID()}`,
      weekKey,
      title: payload.title,
      description: `Personal target for ${weekKey}`,
      metric: payload.metric,
      target: payload.target,
      active: true,
      isCustom: true,
    };
    setProgressState((prev) => {
      const nextProgress: ProgressState = {
        ...prev,
        challenges: [...prev.challenges, newItem],
      };
      syncPrefsToCloud({ progressState: nextProgress });
      return nextProgress;
    });
    addToast(`Added weekly challenge "${payload.title}".`, 'success');
  };

  const handleRemoveChallenge = (challengeId: string) => {
    setProgressState((prev) => {
      const nextProgress: ProgressState = {
        ...prev,
        challenges: prev.challenges.filter((c) => c.id !== challengeId),
      };
      syncPrefsToCloud({ progressState: nextProgress });
      return nextProgress;
    });
  };

  // Welcome friends arriving via generated ?invite=focus link
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('invite') === 'focus') {
        addToast('Welcome! You were invited to plan your week and focus today.', 'success');
        window.history.replaceState({}, '', window.location.pathname);
      }
    } catch {
      // Ignore URL parsing issues
    }
  }, [addToast]);

  const todayName = getTodayDayName();
  const todayTaskCount = useMemo(
    () => activities.filter((a) => a.day === todayName).length,
    [activities, todayName]
  );
  const streakSummary = unifiedProgress.streakSummary;

  if (showQuoteSplash) {
    return (
      <QuoteSplashPage
        appTitle={title}
        subtitleStat={`${todayName} · ${todayTaskCount} ${
          todayTaskCount === 1 ? 'task' : 'tasks'
        } today · ${streakSummary.currentStreak}d streak`}
        quote={openingQuote}
        onNextQuote={() => setOpeningQuote((prev) => pickNextOpeningQuote(prev.id))}
        onContinue={() => setShowQuoteSplash(false)}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <Header
        title={title}
        onTitleChange={(next) => {
          setTitle(next);
          syncPrefsToCloud({ title: next });
        }}
        avatar={avatar}
        onAvatarChange={handleAvatarChange}
        onAvatarError={(msg) => addToast(msg, 'error')}
        isDark={isDark}
        onToggleTheme={() => {
          const nextMode: ThemeMode = isDark ? 'light' : 'dark';
          setThemeMode(nextMode);
          syncPrefsToCloud({ theme: nextMode });
        }}
        user={user}
        cloudError={cloudError}
        onGoogleLogin={handleGoogleLogin}
        onLogout={handleLogout}
        onShowQuotePage={() => {
          setOpeningQuote((prev) => pickNextOpeningQuote(prev.id));
          setShowQuoteSplash(true);
        }}
        onShareSuccess={(msg) => addToast(msg, 'success')}
        soundEnabled={soundEnabled}
        onToggleSound={() => setSoundEnabled((prev) => !prev)}
      />

      {/* Primary Four-Destination Navigation: Home, Progress, Focus, Challenges */}
      <DestinationNav
        active={destination}
        onSelect={setDestination}
        pomodoro={pomodoro}
        activeChallengesCount={unifiedProgress.challenges.filter((c) => c.active).length}
        levelNumber={unifiedProgress.xp.level}
      />

      {destination === 'home' && (
        <>
          {/* Compact Streak Summary Bar on Home */}
          <StreakBanner
            history={streakHistory}
            settings={streakSettings}
            comeback={unifiedProgress.comeback}
            onFreezeYesterday={handleFreezeYesterday}
            onOpenProgress={() => setDestination('progress')}
            onQuickComebackFocus={() => setDestination('focus')}
            highlightLevelUp={highlightLevelUp}
          />

          <Toolbar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            categoryFilter={categoryFilter}
            onCategoryFilterChange={setCategoryFilter}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            completedCount={completedCount}
            totalCount={activities.length}
            onOpenAdd={() => {
              setEditingActivity(null);
              setModalDefaultDay(getTodayDayName());
              setActivityModalOpen(true);
            }}
            onStartNewWeek={handleStartNewWeek}
          />

          <main className="flex-1">
            <PlannerBoard
              activities={filteredActivities}
              timers={timers}
              viewMode={viewMode}
              onToggleComplete={handleToggleComplete}
              onEdit={(act) => {
                setEditingActivity(act);
                setModalDefaultDay(act.day);
                setActivityModalOpen(true);
              }}
              onDuplicate={handleDuplicate}
              onDelete={handleDeleteRequest}
              onOpenAddForDay={(day) => {
                setEditingActivity(null);
                setModalDefaultDay(day);
                setActivityModalOpen(true);
              }}
              onQuickAdd={handleQuickAdd}
              onMoveToDay={handleMoveToDay}
              onRolloverUnfinished={handleRolloverUnfinished}
              onToggleSubtask={handleToggleSubtask}
              onStartTimer={handleStartTimer}
              onPauseTimer={handlePauseTimer}
              onResetTimer={handleResetTimer}
              onStopAlarm={handleStopAlarm}
              onExtendTimer={handleExtendTimer}
              onStartBreak={handleStartBreakFromTask}
              onFocusTask={handleOpenFocusForTask}
            />
          </main>
        </>
      )}

      {destination === 'progress' && (
        <main className="flex-1">
          <ProgressView
            report={unifiedProgress}
            progressState={progressState}
            streakSettings={streakSettings}
            onUpdateStreakSettings={handleUpdateStreakSettings}
            onFreezeYesterday={handleFreezeYesterday}
            onStartFocus={() => setDestination('focus')}
            onGoHome={() => setDestination('home')}
            onStartNewWeek={handleStartNewWeek}
          />
        </main>
      )}

      {destination === 'focus' && (
        <main className="flex-1">
          <FocusView
            pomodoro={pomodoro}
            activities={activities}
            focusSessions={progressState.focusSessions}
            todayFocusMinutes={unifiedProgress.streakSummary.todayFocusMinutes}
            onSelectPreset={handleSelectPomodoroPreset}
            onUpdateCustomDurations={handleUpdateCustomPomodoro}
            onSelectPhase={handleSelectPomodoroPhase}
            onLinkTask={(taskId) => setPomodoro((prev) => ({ ...prev, linkedTaskId: taskId }))}
            onStart={handleStartPomodoro}
            onPause={handlePausePomodoro}
            onReset={handleResetPomodoro}
            onSkipPhase={handleSkipPomodoroPhase}
            onStopAlarm={handleStopPomodoroAlarm}
            onCompleteEarly={handleCompletePomodoroEarly}
            onToggleTaskComplete={handleToggleComplete}
            onToggleSubtask={handleToggleSubtask}
          />
        </main>
      )}

      {destination === 'challenges' && (
        <main className="flex-1">
          <ChallengesView
            weekKey={unifiedProgress.weekKey}
            challenges={unifiedProgress.challenges}
            onToggleChallenge={handleToggleChallenge}
            onAddCustomChallenge={handleAddCustomChallenge}
            onRemoveChallenge={handleRemoveChallenge}
            onOpenFocus={() => setDestination('focus')}
          />
        </main>
      )}

      <ActivityModal
        isOpen={activityModalOpen}
        initialActivity={editingActivity}
        defaultDay={modalDefaultDay}
        onClose={() => {
          setActivityModalOpen(false);
          setEditingActivity(null);
        }}
        onSave={handleSaveTask}
      />

      <ConfirmModal
        isOpen={Boolean(confirmState)}
        title={confirmState?.title || ''}
        description={confirmState?.description || ''}
        confirmLabel={confirmState?.confirmLabel || 'Confirm'}
        danger={confirmState?.danger}
        onConfirm={() => confirmState?.onConfirm()}
        onCancel={() => setConfirmState(null)}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
