# Let's Learn — Security Specification

## 1. Data Invariants
1. Every document lives under `/users/{userId}` and belongs strictly to the authenticated user whose `request.auth.uid == userId`.
2. Users can never read, list, create, modify, or delete another user's profile, lesson progress, project progress, or study sessions.
3. All document IDs (`userId`, `lessonId`, `projectId`, `sessionId`) must match `^[a-zA-Z0-9_\-]+$` with length `<= 128`.
4. All subcollection documents require a valid parent `/users/{userId}` document on create (Master Gate).
5. All string fields have explicit `.size()` bounds and enum fields are validated against static allowlists.
6. Immutable fields (`uid`, `userId`, `lessonId`, `projectId`, `createdAt`) cannot be altered on update.
7. Timestamps (`createdAt`, `updatedAt`) are verified against `request.time`.
8. Shadow fields are rejected via `hasAll` + `hasOnly` on create and `affectedKeys().hasOnly()` on update.

## 2. Adversarial "Dirty Dozen" Payloads (All Must Be Denied)
1. **Cross-user profile read**: `GET /users/victimUid` as `attackerUid` -> `PERMISSION_DENIED`.
2. **Cross-user list sessions**: `LIST /users/victimUid/studySessions` as `attackerUid` -> `PERMISSION_DENIED`.
3. **UID spoofing on create**: `CREATE /users/alice/lessonProgress/html-1` with `{ userId: "bob", ... }` -> `PERMISSION_DENIED`.
4. **Shadow field injection**: `CREATE /users/alice` with extra `{ isAdmin: true }` -> `PERMISSION_DENIED`.
5. **Poisoned document ID**: `CREATE /users/alice/lessonProgress/bad$id with spaces` -> `PERMISSION_DENIED`.
6. **Oversized notes DoW**: `CREATE /users/alice/lessonProgress/html-1` with `notes` > 5000 chars -> `PERMISSION_DENIED`.
7. **Invalid enum status**: `UPDATE /users/alice/lessonProgress/html-1` with `{ status: "hacked" }` -> `PERMISSION_DENIED`.
8. **Out-of-range duration**: `CREATE /users/alice/studySessions/s1` with `{ durationMinutes: 9999 }` -> `PERMISSION_DENIED`.
9. **Spoofed timestamp**: `CREATE /users/alice/studySessions/s1` with client-chosen `createdAt` != `request.time` -> `PERMISSION_DENIED`.
10. **Immutable field tampering**: `UPDATE /users/alice` changing `uid` or `createdAt` -> `PERMISSION_DENIED`.
11. **Unbounded array injection**: `CREATE /users/alice/projectProgress/proj-html` with `completedSteps` of 25 items -> `PERMISSION_DENIED`.
12. **Orphaned subcollection write**: `CREATE /users/newUser/studySessions/s1` before `/users/newUser` exists -> `PERMISSION_DENIED`.
