# Security Specification — Weekly Planner Pro

## 1. Data Invariants
1. **Strict Ownership Isolation**: Every document in `/artifacts/weekly-planner/users/{userId}/activities/{activityId}` and `/artifacts/weekly-planner/users/{userId}/meta/preferences` belongs exclusively to `{userId}` (`request.auth.uid == userId` and `email_verified == true`). No user can read, list, create, update, or delete another user's tasks, avatar, or progress history.
2. **Path & ID Integrity**: All document IDs (`userId`, `activityId`) must satisfy `^[a-zA-Z0-9_\-]+$` with length <= 128, and `activity.id == activityId` and `ownerId == request.auth.uid`.
3. **Strict Schema & No Shadow Fields**: Both `Activity` and `UserPreferences` restrict incoming keys via `hasAll` + `hasOnly` on create and `affectedKeys().hasOnly(...)` on update, rejecting unknown ghost fields.
4. **Immutable Ownership & Creation Timestamp**: `ownerId` and `id` cannot be reassigned after creation; `createdAt` cannot be modified on update.
5. **Server-Enforced Temporal Integrity**: `serverUpdatedAt == request.time` is enforced on every create and update.
6. **Bounded Strings & Arrays**: All strings (`title`, `notes`, `avatar`, `startTime`, `endTime`) and lists (`subtasks <= 30`, `frozenDates <= 365`) enforce explicit `.size()` limits to prevent storage/quota abuse.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-User Read (`GET` / `LIST`)**: User B attempts to read or list `/artifacts/weekly-planner/users/userA/activities` -> `PERMISSION_DENIED`.
2. **Unauthenticated Write**: Anonymous or signed-out request writes to `/artifacts/weekly-planner/users/userA/activities/task-1` -> `PERMISSION_DENIED`.
3. **Unverified Email Spoof**: Signed-in token with `email_verified == false` attempts create/update -> `PERMISSION_DENIED`.
4. **Identity Spoofing on Create**: User A sets `ownerId: "userB"` inside `/artifacts/weekly-planner/users/userA/activities/task-1` -> `PERMISSION_DENIED`.
5. **Shadow / Ghost Field Injection**: User A includes `{ ..., isAdmin: true }` on create or update -> `PERMISSION_DENIED`.
6. **Path ID Poisoning**: User A attempts to create document with 500-char ID or invalid characters `../admin` -> `PERMISSION_DENIED`.
7. **ID Mismatch**: Document written at `/.../activities/task-1` with payload `id: "task-2"` -> `PERMISSION_DENIED`.
8. **Enum Violation**: Task created with `day: "Funday"` or `category: "Crypto"` -> `PERMISSION_DENIED`.
9. **Oversized String Exhaustion**: Task `title` > 200 chars or `notes` > 1000 chars or `avatar` > 200,000 bytes -> `PERMISSION_DENIED`.
10. **Unbounded Array Abuse**: `subtasks` array containing > 30 items -> `PERMISSION_DENIED`.
11. **Client Timestamp Forgery**: Payload omits `serverUpdatedAt` or supplies a client timestamp != `request.time` -> `PERMISSION_DENIED`.
12. **Owner Reassignment on Update**: User A attempts to update `ownerId` or `createdAt` on an existing task -> `PERMISSION_DENIED`.
