/**
 * Security test suite verifying that all "Dirty Dozen" adversarial payloads
 * against Weekly Planner Pro Firestore rules fail with PERMISSION_DENIED.
 * Intended for execution with @firebase/rules-unit-testing against the Firestore emulator.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  actorUid: string | null;
  emailVerified: boolean;
  operation: 'get' | 'list' | 'create' | 'update';
  path: string;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Cross-user list on another user activities collection',
    actorUid: 'user_b',
    emailVerified: true,
    operation: 'list',
    path: 'artifacts/weekly-planner/users/user_a/activities',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unauthenticated create on user activities',
    actorUid: null,
    emailVerified: false,
    operation: 'create',
    path: 'artifacts/weekly-planner/users/user_a/activities/task_1',
    payload: { id: 'task_1', ownerId: 'user_a', title: 'Test', day: 'Monday', category: 'Work', completed: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unverified email token attempting write',
    actorUid: 'user_a',
    emailVerified: false,
    operation: 'create',
    path: 'artifacts/weekly-planner/users/user_a/activities/task_1',
    payload: { id: 'task_1', ownerId: 'user_a', title: 'Test', day: 'Monday', category: 'Work', completed: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Owner identity spoofing inside payload',
    actorUid: 'user_a',
    emailVerified: true,
    operation: 'create',
    path: 'artifacts/weekly-planner/users/user_a/activities/task_1',
    payload: { id: 'task_1', ownerId: 'user_b', title: 'Test', day: 'Monday', category: 'Work', completed: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow ghost field injection (isAdmin)',
    actorUid: 'user_a',
    emailVerified: true,
    operation: 'create',
    path: 'artifacts/weekly-planner/users/user_a/activities/task_1',
    payload: {
      id: 'task_1',
      ownerId: 'user_a',
      title: 'Test',
      day: 'Monday',
      category: 'Work',
      completed: false,
      isAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Invalid document ID characters (path poisoning)',
    actorUid: 'user_a',
    emailVerified: true,
    operation: 'create',
    path: 'artifacts/weekly-planner/users/user_a/activities/bad$id!',
    payload: { id: 'bad$id!', ownerId: 'user_a', title: 'Test', day: 'Monday', category: 'Work', completed: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Mismatched payload id vs path activityId',
    actorUid: 'user_a',
    emailVerified: true,
    operation: 'create',
    path: 'artifacts/weekly-planner/users/user_a/activities/task_1',
    payload: { id: 'task_2', ownerId: 'user_a', title: 'Test', day: 'Monday', category: 'Work', completed: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Invalid day or category enum',
    actorUid: 'user_a',
    emailVerified: true,
    operation: 'create',
    path: 'artifacts/weekly-planner/users/user_a/activities/task_1',
    payload: { id: 'task_1', ownerId: 'user_a', title: 'Test', day: 'Funday', category: 'Other', completed: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Oversized title or avatar payload exhaustion',
    actorUid: 'user_a',
    emailVerified: true,
    operation: 'create',
    path: 'artifacts/weekly-planner/users/user_a/activities/task_1',
    payload: {
      id: 'task_1',
      ownerId: 'user_a',
      title: 'A'.repeat(250),
      day: 'Monday',
      category: 'Work',
      completed: false,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Unbounded subtasks list exceeding 30 items',
    actorUid: 'user_a',
    emailVerified: true,
    operation: 'create',
    path: 'artifacts/weekly-planner/users/user_a/activities/task_1',
    payload: {
      id: 'task_1',
      ownerId: 'user_a',
      title: 'Test',
      day: 'Monday',
      category: 'Work',
      completed: false,
      subtasks: Array.from({ length: 35 }, (_, i) => ({ id: `${i}`, text: 'step', done: false })),
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Client timestamp forgery on serverUpdatedAt',
    actorUid: 'user_a',
    emailVerified: true,
    operation: 'create',
    path: 'artifacts/weekly-planner/users/user_a/activities/task_1',
    payload: {
      id: 'task_1',
      ownerId: 'user_a',
      title: 'Test',
      day: 'Monday',
      category: 'Work',
      completed: false,
      serverUpdatedAt: 9999999999999,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Mutation of immutable ownerId during update',
    actorUid: 'user_a',
    emailVerified: true,
    operation: 'update',
    path: 'artifacts/weekly-planner/users/user_a/activities/task_1',
    payload: { ownerId: 'user_b' },
    expected: 'PERMISSION_DENIED',
  },
];
