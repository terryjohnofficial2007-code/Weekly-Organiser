import type {
  Activity,
  CategoryKey,
  DailyCompletionRecord,
  DayName,
  StreakSettings,
} from '../types/planner';
import { CATEGORIES, DAYS } from './constants';

export function formatDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayDateKey(): string {
  return formatDateKey(new Date());
}

export function getYesterdayDateKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return formatDateKey(d);
}

export function getTodayDayName(): DayName {
  // JS getDay(): 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  const jsDay = new Date().getDay();
  const index = jsDay === 0 ? 6 : jsDay - 1;
  return DAYS[index];
}

export function getRecentDateKeys(count: number): string[] {
  const keys: string[] = [];
  const base = new Date();
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(base);
    d.setDate(base.getDate() - i);
    keys.push(formatDateKey(d));
  }
  return keys;
}

export function getCurrentWeekDateKeys(): string[] {
  const today = new Date();
  const jsDay = today.getDay();
  const diffToMonday = jsDay === 0 ? -6 : 1 - jsDay;
  const monday = new Date(today);
  monday.setDate(today.getDate() + diffToMonday);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return formatDateKey(d);
  });
}

export function isWeekendDateKey(dateKey: string): boolean {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const day = dt.getDay();
  return day === 0 || day === 6;
}

export function formatShortDateLabel(dateKey: string): { weekday: string; dayNum: string } {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const weekday = dt.toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 2);
  return { weekday, dayNum: String(d) };
}

export function autoDetectCategory(title: string): CategoryKey {
  const t = title.toLowerCase();
  if (
    t.includes('work') ||
    t.includes('job') ||
    t.includes('sync') ||
    t.includes('client') ||
    t.includes('office') ||
    t.includes('meeting') ||
    t.includes('standup')
  ) {
    return 'Work';
  }
  if (
    t.includes('code') ||
    t.includes('study') ||
    t.includes('read') ||
    t.includes('learn') ||
    t.includes('class') ||
    t.includes('exam') ||
    t.includes('lecture')
  ) {
    return 'Study';
  }
  if (
    t.includes('gym') ||
    t.includes('workout') ||
    t.includes('run') ||
    t.includes('fitness') ||
    t.includes('health') ||
    t.includes('yoga') ||
    t.includes('walk')
  ) {
    return 'Fitness';
  }
  if (
    t.includes('personal') ||
    t.includes('movie') ||
    t.includes('anime') ||
    t.includes('home') ||
    t.includes('family') ||
    t.includes('errand')
  ) {
    return 'Personal';
  }
  return 'General';
}

export interface ParsedQuickAdd {
  title: string;
  category: CategoryKey;
  durationMinutes: number;
  startTime?: string;
  endTime?: string;
}

function normalizeTimeToken(token: string): string {
  const [hStr, mStr] = token.split(':');
  return `${hStr.padStart(2, '0')}:${mStr}`;
}

export function parseQuickAddInput(rawInput: string): ParsedQuickAdd {
  let working = rawInput.trim();
  let startTime: string | undefined;
  let endTime: string | undefined;
  let durationMinutes = 25;

  // Match time range first: e.g., 18:00-19:30 or 9:00-10:00
  const rangeMatch = working.match(/\b([01]?\d|2[0-3]):([0-5]\d)\s*[-–]\s*([01]?\d|2[0-3]):([0-5]\d)\b/);
  if (rangeMatch) {
    startTime = normalizeTimeToken(`${rangeMatch[1]}:${rangeMatch[2]}`);
    endTime = normalizeTimeToken(`${rangeMatch[3]}:${rangeMatch[4]}`);
    durationMinutes = Math.round(calculateDurationSeconds(startTime, endTime, 25) / 60);
    working = working.replace(rangeMatch[0], ' ');
  } else {
    // Match single start time: e.g., 18:00 or 9:30
    const timeMatch = working.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
    if (timeMatch) {
      startTime = normalizeTimeToken(`${timeMatch[1]}:${timeMatch[2]}`);
      working = working.replace(timeMatch[0], ' ');
    }
  }

  // Match duration like 45m, 30min, 1h, 1.5h
  const durMatch = working.match(/\b(\d+(?:\.\d+)?)\s*(h|hr|hrs|hour|hours|m|min|mins|minute|minutes)\b/i);
  if (durMatch) {
    const num = parseFloat(durMatch[1]);
    const unit = durMatch[2].toLowerCase();
    const mins = unit.startsWith('h') ? Math.round(num * 60) : Math.round(num);
    if (mins > 0 && mins <= 360) {
      durationMinutes = mins;
    }
    working = working.replace(durMatch[0], ' ');
  }

  const cleanedTitle = working.replace(/\s+/g, ' ').trim() || rawInput.trim();

  return {
    title: cleanedTitle,
    category: autoDetectCategory(rawInput),
    durationMinutes,
    startTime,
    endTime,
  };
}

export function calculateDurationSeconds(
  startTime?: string,
  endTime?: string,
  durationMinutes?: number
): number {
  if (startTime && endTime) {
    const [h1, m1] = startTime.split(':').map(Number);
    const [h2, m2] = endTime.split(':').map(Number);
    if (!Number.isNaN(h1) && !Number.isNaN(m1) && !Number.isNaN(h2) && !Number.isNaN(m2)) {
      const startMinutes = h1 * 60 + m1;
      let endMinutes = h2 * 60 + m2;
      if (endMinutes < startMinutes) endMinutes += 24 * 60;
      const diffMinutes = endMinutes - startMinutes;
      if (diffMinutes > 0) return diffMinutes * 60;
    }
  }
  if (durationMinutes && durationMinutes > 0) {
    return Math.round(durationMinutes * 60);
  }
  return 300; // 5m fallback
}

export function isOvernightTimeRange(startTime?: string, endTime?: string): boolean {
  if (!startTime || !endTime) return false;
  const [h1, m1] = startTime.split(':').map(Number);
  const [h2, m2] = endTime.split(':').map(Number);
  return h2 * 60 + m2 < h1 * 60 + m1;
}

export function formatTimeSeconds(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDurationBadge(seconds: number): string {
  const mins = Math.round(seconds / 60);
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`;
  }
  return `${mins}m`;
}

export function sortActivitiesByTime(list: Activity[]): Activity[] {
  return [...list].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    return (a.startTime || '99:99').localeCompare(b.startTime || '99:99');
  });
}

export interface StreakDayCell {
  dateKey: string;
  weekday: string;
  dayNum: string;
  isToday: boolean;
  isWeekend: boolean;
  qualified: boolean;
  frozen: boolean;
  protectedRest: boolean;
  completedCount: number;
  focusMinutes: number;
}

export interface StreakSummary {
  currentStreak: number;
  longestStreak: number;
  loginStreak: number;
  longestLoginStreak: number;
  todayQualified: boolean;
  todayCompleted: number;
  todayFocusMinutes: number;
  weeklyCompleted: number;
  weeklyFocusMinutes: number;
  totalActiveDays: number;
  canFreezeYesterday: boolean;
  timeline: StreakDayCell[];
  categoryStreaks: Array<{
    key: CategoryKey;
    label: string;
    current: number;
    best: number;
    todayDone: boolean;
  }>;
}

function isDayVisitedOrActive(rec: DailyCompletionRecord | undefined): boolean {
  if (!rec) return false;
  return Boolean(rec.visited) || rec.completedCount >= 1 || rec.focusMinutes >= 1;
}

function isDayQualifiedForMode(
  rec: DailyCompletionRecord | undefined,
  settings: StreakSettings
): boolean {
  if (!rec) return false;
  if (settings.mode === 'quota') {
    return rec.completedCount >= settings.dailyTaskTarget;
  }
  if (settings.mode === 'focus') {
    return rec.focusMinutes >= settings.dailyFocusTarget;
  }
  // 'daily' or 'category' global momentum progresses on every daily login or task
  return isDayVisitedOrActive(rec);
}

export function computeStreakSummary(
  history: Record<string, DailyCompletionRecord>,
  settings: StreakSettings
): StreakSummary {
  const todayKey = getTodayDateKey();
  const yesterdayKey = getYesterdayDateKey();
  const frozenSet = new Set(settings.frozenDates);
  const recent14 = getRecentDateKeys(14);
  const weekKeys = getCurrentWeekDateKeys();

  const todayRec = history[todayKey];
  const todayQualified = isDayQualifiedForMode(todayRec, settings) || frozenSet.has(todayKey);

  // Build 14-day visual timeline
  const timeline: StreakDayCell[] = recent14.map((dateKey) => {
    const rec = history[dateKey];
    const isWeekend = isWeekendDateKey(dateKey);
    const frozen = frozenSet.has(dateKey);
    const qualified = isDayQualifiedForMode(rec, settings);
    const protectedRest = !qualified && !frozen && settings.protectWeekends && isWeekend;
    const { weekday, dayNum } = formatShortDateLabel(dateKey);

    return {
      dateKey,
      weekday,
      dayNum,
      isToday: dateKey === todayKey,
      isWeekend,
      qualified,
      frozen,
      protectedRest,
      completedCount: rec?.completedCount ?? 0,
      focusMinutes: rec?.focusMinutes ?? 0,
    };
  });

  // Compute current streak (up to 365 days lookback)
  const lookbackKeys = getRecentDateKeys(365);
  let currentStreak = 0;
  let anchorIdx = lookbackKeys.length - 1; // Today

  if (!todayQualified) {
    // Allow today to be pending without breaking yesterday's streak
    anchorIdx = lookbackKeys.length - 2;
  }

  // Track if we hit at least one real qualified/frozen day before bridging rest weekends
  let hasRealActivity = false;
  let pendingRestBridge = 0;

  for (let i = anchorIdx; i >= 0; i--) {
    const key = lookbackKeys[i];
    const rec = history[key];
    const qualified = isDayQualifiedForMode(rec, settings);
    const frozen = frozenSet.has(key);
    const isRest = settings.protectWeekends && isWeekendDateKey(key);

    if (qualified || frozen) {
      hasRealActivity = true;
      currentStreak += 1;
      pendingRestBridge = 0;
    } else if (isRest) {
      // Bridge protected weekends without inflating streak count
      pendingRestBridge += 1;
      if (pendingRestBridge > 2) break;
    } else {
      break;
    }
  }

  if (!hasRealActivity) {
    currentStreak = 0;
  }

  // Compute longest streak across known history + 365 lookback
  let longestStreak = 0;
  let running = 0;
  for (let i = 0; i < lookbackKeys.length; i++) {
    const key = lookbackKeys[i];
    const rec = history[key];
    const qualified = isDayQualifiedForMode(rec, settings);
    const frozen = frozenSet.has(key);
    const isRest = settings.protectWeekends && isWeekendDateKey(key);

    if (qualified || frozen) {
      running += 1;
      if (running > longestStreak) longestStreak = running;
    } else if (!isRest) {
      running = 0;
    }
  }
  if (currentStreak > longestStreak) longestStreak = currentStreak;

  // Compute daily login/check-in streak (drives progressive fire from Day 1 -> Day 7 kindling -> beyond)
  const todayVisited = isDayVisitedOrActive(todayRec) || frozenSet.has(todayKey);
  let loginStreak = 0;
  let loginAnchorIdx = todayVisited ? lookbackKeys.length - 1 : lookbackKeys.length - 2;
  let hasLoginActivity = false;
  let loginRestBridge = 0;

  for (let i = loginAnchorIdx; i >= 0; i--) {
    const key = lookbackKeys[i];
    const rec = history[key];
    const visited = isDayVisitedOrActive(rec);
    const frozen = frozenSet.has(key);
    const isRest = settings.protectWeekends && isWeekendDateKey(key);

    if (visited || frozen) {
      hasLoginActivity = true;
      loginStreak += 1;
      loginRestBridge = 0;
    } else if (isRest) {
      loginRestBridge += 1;
      if (loginRestBridge > 2) break;
    } else {
      break;
    }
  }
  if (!hasLoginActivity) loginStreak = 0;

  let longestLoginStreak = 0;
  let loginRun = 0;
  for (let i = 0; i < lookbackKeys.length; i++) {
    const key = lookbackKeys[i];
    const rec = history[key];
    const visited = isDayVisitedOrActive(rec);
    const frozen = frozenSet.has(key);
    const isRest = settings.protectWeekends && isWeekendDateKey(key);
    if (visited || frozen) {
      loginRun += 1;
      if (loginRun > longestLoginStreak) longestLoginStreak = loginRun;
    } else if (!isRest) {
      loginRun = 0;
    }
  }
  if (loginStreak > longestLoginStreak) longestLoginStreak = loginStreak;

  // Weekly totals
  let weeklyCompleted = 0;
  let weeklyFocusMinutes = 0;
  for (const wk of weekKeys) {
    const r = history[wk];
    if (r) {
      weeklyCompleted += r.completedCount;
      weeklyFocusMinutes += r.focusMinutes;
    }
  }

  const totalActiveDays = Object.values(history).filter(
    (r) => r.visited || r.completedCount > 0 || r.focusMinutes > 0
  ).length;

  // Can freeze yesterday?
  const yesterdayRec = history[yesterdayKey];
  const yesterdayQualified =
    isDayQualifiedForMode(yesterdayRec, settings) || frozenSet.has(yesterdayKey);
  const yesterdayProtectedRest = settings.protectWeekends && isWeekendDateKey(yesterdayKey);
  const canFreezeYesterday =
    !yesterdayQualified && !yesterdayProtectedRest && settings.shieldsRemaining > 0;

  // Per-category streaks
  const categoryKeys = Object.keys(CATEGORIES) as CategoryKey[];
  const categoryStreaks = categoryKeys.map((catKey) => {
    const todayDone = (history[todayKey]?.categoryCounts?.[catKey] ?? 0) > 0;
    let catCurrent = 0;
    let startIdx = todayDone ? lookbackKeys.length - 1 : lookbackKeys.length - 2;
    for (let i = startIdx; i >= 0; i--) {
      const k = lookbackKeys[i];
      const count = history[k]?.categoryCounts?.[catKey] ?? 0;
      const isRest = settings.protectWeekends && isWeekendDateKey(k);
      if (count > 0 || frozenSet.has(k)) {
        catCurrent += 1;
      } else if (!isRest) {
        break;
      }
    }
    let catBest = catCurrent;
    let catRun = 0;
    for (let i = 0; i < lookbackKeys.length; i++) {
      const k = lookbackKeys[i];
      const count = history[k]?.categoryCounts?.[catKey] ?? 0;
      const isRest = settings.protectWeekends && isWeekendDateKey(k);
      if (count > 0 || frozenSet.has(k)) {
        catRun += 1;
        if (catRun > catBest) catBest = catRun;
      } else if (!isRest) {
        catRun = 0;
      }
    }

    return {
      key: catKey,
      label: CATEGORIES[catKey].shortLabel,
      current: catCurrent,
      best: catBest,
      todayDone,
    };
  });

  return {
    currentStreak,
    longestStreak,
    loginStreak,
    longestLoginStreak,
    todayQualified,
    todayCompleted: todayRec?.completedCount ?? 0,
    todayFocusMinutes: todayRec?.focusMinutes ?? 0,
    weeklyCompleted,
    weeklyFocusMinutes,
    totalActiveDays,
    canFreezeYesterday,
    timeline,
    categoryStreaks,
  };
}

/**
 * Resizes and center-crops an uploaded image (e.g., high-res phone photo)
 * into a compact 256x256 Data URL so it safely fits in localStorage and Firestore.
 */
export function compressAvatarFile(file: File, targetSize = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = targetSize;
        canvas.height = targetSize;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('Canvas 2D context unavailable'));
          return;
        }

        const minSide = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
        const sx = Math.max(0, Math.floor(((img.naturalWidth || img.width) - minSide) / 2));
        const sy = Math.max(0, Math.floor(((img.naturalHeight || img.height) - minSide) / 2));

        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, targetSize, targetSize);
        URL.revokeObjectURL(objectUrl);

        let dataUrl = canvas.toDataURL('image/webp', 0.84);
        if (!dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.84);
        }
        resolve(dataUrl);
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not decode image file'));
    };
    img.src = objectUrl;
  });
}
