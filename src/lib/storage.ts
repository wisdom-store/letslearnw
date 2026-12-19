import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import {
  LessonProgressRecord,
  LessonStatus,
  OperationType,
  ProjectProgressRecord,
  ProjectStatus,
  SCHEMA_LIMITS,
  StudySessionRecord,
  ThemeMode,
  TrackId,
  UserProfile,
  VALID_TRACK_IDS,
} from '../types';
import { db, handleFirestoreError } from './firebase';

function clampNumber(value: number, min: number, max: number): number {
  const num = Number.isFinite(value) ? Math.round(value) : min;
  return Math.max(min, Math.min(max, num));
}

function sanitizeTrack(trackId: string): TrackId {
  return VALID_TRACK_IDS.includes(trackId as TrackId)
    ? (trackId as TrackId)
    : 'html-foundations';
}

function sanitizeDisplayName(name: string | null | undefined, email: string): string {
  const fallback = email.split('@')[0] || 'Learner';
  const trimmed = (name || fallback).trim();
  return trimmed.slice(0, SCHEMA_LIMITS.DISPLAY_NAME_MAX) || 'Learner';
}

function sanitizeRepoUrl(url: string): string {
  const trimmed = url.trim().slice(0, SCHEMA_LIMITS.REPO_URL_MAX);
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return '';
}

function generateSessionId(): string {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 10);
  return `sess_${ts}_${rand}`;
}

export async function ensureUserProfile(
  user: User,
  preferredDisplayName?: string,
  preferredTheme: ThemeMode = 'light',
): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }

    const email = (user.email || `${user.uid}@example.com`).trim().slice(0, SCHEMA_LIMITS.EMAIL_MAX);
    const displayName = sanitizeDisplayName(preferredDisplayName ?? user.displayName, email);
    const payload: Record<string, unknown> = {
      uid: user.uid,
      displayName,
      email,
      dailyGoalMinutes: 30,
      targetFocus: 'html-foundations',
      theme: preferredTheme,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (user.photoURL && user.photoURL.length <= SCHEMA_LIMITS.PHOTO_URL_MAX) {
      payload.photoURL = user.photoURL;
    }

    await setDoc(ref, payload);
    return {
      uid: user.uid,
      displayName,
      email,
      photoURL: payload.photoURL as string | undefined,
      dailyGoalMinutes: 30,
      targetFocus: 'html-foundations',
      theme: preferredTheme,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  patch: {
    displayName?: string;
    dailyGoalMinutes?: number;
    targetFocus?: TrackId;
    theme?: ThemeMode;
  },
): Promise<void> {
  const path = `users/${uid}`;
  const safePatch: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (patch.displayName !== undefined) {
    const trimmed = patch.displayName.trim().slice(0, SCHEMA_LIMITS.DISPLAY_NAME_MAX);
    if (trimmed.length >= SCHEMA_LIMITS.DISPLAY_NAME_MIN) {
      safePatch.displayName = trimmed;
    }
  }
  if (patch.dailyGoalMinutes !== undefined) {
    safePatch.dailyGoalMinutes = clampNumber(
      patch.dailyGoalMinutes,
      SCHEMA_LIMITS.DAILY_GOAL_MIN,
      SCHEMA_LIMITS.DAILY_GOAL_MAX,
    );
  }
  if (patch.targetFocus !== undefined) {
    safePatch.targetFocus = sanitizeTrack(patch.targetFocus);
  }
  if (patch.theme !== undefined) {
    safePatch.theme = patch.theme === 'dark' ? 'dark' : 'light';
  }

  try {
    await updateDoc(doc(db, 'users', uid), safePatch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAllLessonProgress(
  uid: string,
): Promise<Record<string, LessonProgressRecord>> {
  const path = `users/${uid}/lessonProgress`;
  try {
    const q = query(collection(db, 'users', uid, 'lessonProgress'), where('userId', '==', uid), limit(100));
    const snap = await getDocs(q);
    const map: Record<string, LessonProgressRecord> = {};
    snap.forEach((d) => {
      const data = d.data() as LessonProgressRecord;
      map[d.id] = data;
    });
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveLessonProgress(
  uid: string,
  lessonId: string,
  trackId: TrackId,
  existing: LessonProgressRecord | undefined,
  updates: Partial<{ status: LessonStatus; quizPassed: boolean; notes: string }>,
): Promise<LessonProgressRecord> {
  const path = `users/${uid}/lessonProgress/${lessonId}`;
  const nextStatus: LessonStatus = updates.status ?? existing?.status ?? 'not_started';
  const nextQuizPassed: boolean = updates.quizPassed ?? existing?.quizPassed ?? false;
  const nextNotes: string = (updates.notes ?? existing?.notes ?? '').slice(0, SCHEMA_LIMITS.NOTES_MAX);

  try {
    const ref = doc(db, 'users', uid, 'lessonProgress', lessonId);
    if (!existing) {
      await setDoc(ref, {
        userId: uid,
        lessonId,
        trackId: sanitizeTrack(trackId),
        status: nextStatus,
        quizPassed: nextQuizPassed,
        notes: nextNotes,
        updatedAt: serverTimestamp(),
      });
    } else {
      const patch: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (updates.status !== undefined) patch.status = nextStatus;
      if (updates.quizPassed !== undefined) patch.quizPassed = nextQuizPassed;
      if (updates.notes !== undefined) patch.notes = nextNotes;
      await updateDoc(ref, patch);
    }

    return {
      userId: uid,
      lessonId,
      trackId: sanitizeTrack(trackId),
      status: nextStatus,
      quizPassed: nextQuizPassed,
      notes: nextNotes,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchAllProjectProgress(
  uid: string,
): Promise<Record<string, ProjectProgressRecord>> {
  const path = `users/${uid}/projectProgress`;
  try {
    const q = query(collection(db, 'users', uid, 'projectProgress'), where('userId', '==', uid), limit(50));
    const snap = await getDocs(q);
    const map: Record<string, ProjectProgressRecord> = {};
    snap.forEach((d) => {
      const data = d.data() as ProjectProgressRecord;
      map[d.id] = data;
    });
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveProjectProgress(
  uid: string,
  projectId: string,
  existing: ProjectProgressRecord | undefined,
  updates: Partial<{ status: ProjectStatus; completedSteps: string[]; repoUrl: string }>,
): Promise<ProjectProgressRecord> {
  const path = `users/${uid}/projectProgress/${projectId}`;
  const nextStatus: ProjectStatus = updates.status ?? existing?.status ?? 'planned';
  const nextSteps = (updates.completedSteps ?? existing?.completedSteps ?? [])
    .filter((s) => typeof s === 'string' && s.length > 0 && s.length <= 64)
    .slice(0, SCHEMA_LIMITS.PROJECT_STEPS_MAX);
  const nextRepoUrl =
    updates.repoUrl !== undefined ? sanitizeRepoUrl(updates.repoUrl) : sanitizeRepoUrl(existing?.repoUrl ?? '');

  try {
    const ref = doc(db, 'users', uid, 'projectProgress', projectId);
    if (!existing) {
      await setDoc(ref, {
        userId: uid,
        projectId,
        status: nextStatus,
        completedSteps: nextSteps,
        repoUrl: nextRepoUrl,
        updatedAt: serverTimestamp(),
      });
    } else {
      const patch: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (updates.status !== undefined) patch.status = nextStatus;
      if (updates.completedSteps !== undefined) patch.completedSteps = nextSteps;
      if (updates.repoUrl !== undefined) patch.repoUrl = nextRepoUrl;
      await updateDoc(ref, patch);
    }

    return {
      userId: uid,
      projectId,
      status: nextStatus,
      completedSteps: nextSteps,
      repoUrl: nextRepoUrl,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchStudySessions(uid: string): Promise<StudySessionRecord[]> {
  const path = `users/${uid}/studySessions`;
  try {
    const q = query(
      collection(db, 'users', uid, 'studySessions'),
      where('userId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(150),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<StudySessionRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createStudySession(
  uid: string,
  input: {
    lessonId: string;
    trackId: TrackId;
    topicTitle: string;
    durationMinutes: number;
    sessionDate: string;
    note: string;
  },
): Promise<StudySessionRecord> {
  const sessionId = generateSessionId();
  const path = `users/${uid}/studySessions/${sessionId}`;

  const safeLessonId = SCHEMA_LIMITS.ID_PATTERN.test(input.lessonId)
    ? input.lessonId.slice(0, SCHEMA_LIMITS.LESSON_ID_MAX)
    : '';
  const safeTitle =
    input.topicTitle.trim().slice(0, SCHEMA_LIMITS.TOPIC_TITLE_MAX) || 'Web development study';
  const safeDuration = clampNumber(
    input.durationMinutes,
    SCHEMA_LIMITS.SESSION_DURATION_MIN,
    SCHEMA_LIMITS.SESSION_DURATION_MAX,
  );
  const safeDate = SCHEMA_LIMITS.DATE_PATTERN.test(input.sessionDate)
    ? input.sessionDate
    : new Date().toISOString().slice(0, 10);
  const safeNote = input.note.trim().slice(0, SCHEMA_LIMITS.SESSION_NOTE_MAX);
  const safeTrack = sanitizeTrack(input.trackId);

  try {
    await setDoc(doc(db, 'users', uid, 'studySessions', sessionId), {
      userId: uid,
      lessonId: safeLessonId,
      trackId: safeTrack,
      topicTitle: safeTitle,
      durationMinutes: safeDuration,
      sessionDate: safeDate,
      note: safeNote,
      createdAt: serverTimestamp(),
    });

    return {
      id: sessionId,
      userId: uid,
      lessonId: safeLessonId,
      trackId: safeTrack,
      topicTitle: safeTitle,
      durationMinutes: safeDuration,
      sessionDate: safeDate,
      note: safeNote,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteStudySession(uid: string, sessionId: string): Promise<void> {
  const path = `users/${uid}/studySessions/${sessionId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'studySessions', sessionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
