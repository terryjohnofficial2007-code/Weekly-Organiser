import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  Activity,
  DailyCompletionRecord,
  ProgressState,
  StreakSettings,
  ThemeMode,
} from '../types/planner';

const APP_ID = 'weekly-planner';

// Initialize provisioned Firebase app and dedicated Firestore database instance
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Validate Connection to Firestore on boot
async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export interface CloudPreferencesPayload {
  ownerId?: string;
  title?: string;
  avatar?: string;
  theme?: ThemeMode;
  streakSettings?: StreakSettings;
  streakHistory?: Record<string, DailyCompletionRecord>;
  progressState?: ProgressState;
  updatedAt?: number;
}

function sanitizeActivityForCloud(uid: string, activity: Activity): Record<string, unknown> {
  const docPayload: Record<string, unknown> = {
    id: activity.id.slice(0, 128),
    ownerId: uid,
    title: (activity.title.trim() || 'Untitled Task').slice(0, 200),
    day: activity.day,
    category: activity.category,
    completed: Boolean(activity.completed),
    serverUpdatedAt: serverTimestamp(),
  };

  if (typeof activity.startTime === 'string' && activity.startTime.trim()) {
    docPayload.startTime = activity.startTime.trim().slice(0, 10);
  }
  if (typeof activity.endTime === 'string' && activity.endTime.trim()) {
    docPayload.endTime = activity.endTime.trim().slice(0, 10);
  }
  if (typeof activity.durationMinutes === 'number' && Number.isFinite(activity.durationMinutes)) {
    docPayload.durationMinutes = Math.max(0, Math.min(1440, Math.round(activity.durationMinutes)));
  }
  if (typeof activity.notes === 'string' && activity.notes.trim()) {
    docPayload.notes = activity.notes.trim().slice(0, 1000);
  }
  if (Array.isArray(activity.subtasks)) {
    docPayload.subtasks = activity.subtasks.slice(0, 30).map((s) => ({
      id: String(s.id).slice(0, 128),
      text: String(s.text).slice(0, 200),
      done: Boolean(s.done),
    }));
  }
  if (typeof activity.recurring === 'boolean') {
    docPayload.recurring = activity.recurring;
  }
  if (typeof activity.createdAt === 'number' && Number.isFinite(activity.createdAt)) {
    docPayload.createdAt = activity.createdAt;
  }

  return docPayload;
}

function sanitizePreferencesForCloud(
  uid: string,
  payload: CloudPreferencesPayload
): Record<string, unknown> {
  const docPayload: Record<string, unknown> = {
    ownerId: uid,
    updatedAt: Date.now(),
    serverUpdatedAt: serverTimestamp(),
  };

  if (typeof payload.title === 'string' && payload.title.trim()) {
    docPayload.title = payload.title.trim().slice(0, 64);
  }
  if (typeof payload.avatar === 'string' && payload.avatar.length <= 200000) {
    docPayload.avatar = payload.avatar;
  }
  if (payload.theme === 'light' || payload.theme === 'dark' || payload.theme === 'system') {
    docPayload.theme = payload.theme;
  }
  if (payload.streakSettings) {
    docPayload.streakSettings = {
      ...payload.streakSettings,
      frozenDates: Array.isArray(payload.streakSettings.frozenDates)
        ? payload.streakSettings.frozenDates.slice(0, 365)
        : [],
    };
  }
  if (payload.streakHistory) {
    const entries = Object.entries(payload.streakHistory).slice(-2000);
    docPayload.streakHistory = Object.fromEntries(entries);
  }
  if (payload.progressState) {
    docPayload.progressState = payload.progressState;
  }

  return docPayload;
}

export function subscribeAuthState(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, (user) => {
    if (user && !user.isAnonymous) {
      callback(user);
    } else {
      callback(null);
    }
  });
}

export async function signInWithGooglePopup(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const result = await signInWithPopup(auth, provider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

const seededUsersThisSession = new Set<string>();

export async function seedInitialLocalActivitiesIfEmpty(
  uid: string,
  localFallbackActivities: Activity[]
): Promise<void> {
  if (seededUsersThisSession.has(uid) || localFallbackActivities.length === 0) return;
  seededUsersThisSession.add(uid);

  const colPath = `artifacts/${APP_ID}/users/${uid}/activities`;
  try {
    const q = query(collection(db, colPath), where('ownerId', '==', uid), limit(1));
    const existingSnap = await getDocs(q);
    if (!existingSnap.empty) return;

    const batchItems = localFallbackActivities.slice(0, 10);
    await Promise.all(
      batchItems.map((act) =>
        setDoc(doc(db, colPath, act.id), sanitizeActivityForCloud(uid, act))
      )
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, colPath);
  }
}

export function subscribeUserActivities(
  uid: string,
  localFallbackActivities: Activity[],
  onData: (activities: Activity[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const colPath = `artifacts/${APP_ID}/users/${uid}/activities`;
  void seedInitialLocalActivitiesIfEmpty(uid, localFallbackActivities).catch(() => {
    // Error logged via handleFirestoreError; snapshot listener below handles ongoing state
  });

  const q = query(collection(db, colPath), where('ownerId', '==', uid), limit(250));

  return onSnapshot(
    q,
    (snapshot) => {
      const list: Activity[] = [];
      snapshot.forEach((d) => {
        const data = d.data() as Activity & { ownerId?: string; serverUpdatedAt?: unknown };
        list.push({
          id: d.id,
          title: data.title,
          day: data.day,
          category: data.category,
          startTime: data.startTime,
          endTime: data.endTime,
          durationMinutes: data.durationMinutes,
          notes: data.notes,
          subtasks: data.subtasks,
          completed: Boolean(data.completed),
          recurring: data.recurring,
          createdAt: data.createdAt,
        });
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, colPath);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(error)));
      }
    }
  );
}

export async function saveActivityToCloud(uid: string, activity: Activity): Promise<void> {
  const docPath = `artifacts/${APP_ID}/users/${uid}/activities/${activity.id}`;
  try {
    await setDoc(doc(db, docPath), sanitizeActivityForCloud(uid, activity));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function deleteActivityFromCloud(uid: string, activityId: string): Promise<void> {
  const docPath = `artifacts/${APP_ID}/users/${uid}/activities/${activityId}`;
  try {
    await deleteDoc(doc(db, docPath));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export async function loadPreferencesFromCloud(
  uid: string
): Promise<CloudPreferencesPayload | null> {
  const docPath = `artifacts/${APP_ID}/users/${uid}/meta/preferences`;
  try {
    const snap = await getDoc(doc(db, docPath));
    if (!snap.exists()) return null;
    return snap.data() as CloudPreferencesPayload;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }
}

export function subscribePreferencesFromCloud(
  uid: string,
  onPrefs: (prefs: CloudPreferencesPayload) => void
): Unsubscribe {
  const docPath = `artifacts/${APP_ID}/users/${uid}/meta/preferences`;
  return onSnapshot(
    doc(db, docPath),
    (snap) => {
      if (snap.exists()) {
        onPrefs(snap.data() as CloudPreferencesPayload);
      }
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, docPath);
      } catch {
        // Structured error logged via handleFirestoreError
      }
    }
  );
}

export async function savePreferencesToCloud(
  uid: string,
  payload: CloudPreferencesPayload
): Promise<void> {
  const docPath = `artifacts/${APP_ID}/users/${uid}/meta/preferences`;
  try {
    await setDoc(doc(db, docPath), sanitizePreferencesForCloud(uid, payload), { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}
