import { Timestamp } from 'firebase/firestore';

export type TrackId =
  | 'html-foundations'
  | 'css-layout'
  | 'javascript'
  | 'react-ts'
  | 'backend-apis'
  | 'fullstack-deploy';

export type LessonStatus = 'not_started' | 'in_progress' | 'completed';
export type ProjectStatus = 'planned' | 'building' | 'shipped';
export type ThemeMode = 'light' | 'dark';
export type AppView = 'roadmap' | 'study' | 'progress' | 'projects' | 'tutor';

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

/**
 * Validation constants synced verbatim with firebase-blueprint.json
 */
export const SCHEMA_LIMITS = {
  UID_MAX: 128,
  DISPLAY_NAME_MIN: 1,
  DISPLAY_NAME_MAX: 80,
  EMAIL_MIN: 3,
  EMAIL_MAX: 160,
  PHOTO_URL_MAX: 500,
  DAILY_GOAL_MIN: 5,
  DAILY_GOAL_MAX: 480,
  LESSON_ID_MAX: 64,
  NOTES_MAX: 5000,
  PROJECT_ID_MAX: 64,
  PROJECT_STEPS_MAX: 15,
  REPO_URL_MAX: 300,
  TOPIC_TITLE_MIN: 1,
  TOPIC_TITLE_MAX: 120,
  SESSION_DURATION_MIN: 1,
  SESSION_DURATION_MAX: 720,
  SESSION_NOTE_MAX: 500,
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  DATE_PATTERN: /^\d{4}-\d{2}-\d{2}$/,
} as const;

export const VALID_TRACK_IDS: TrackId[] = [
  'html-foundations',
  'css-layout',
  'javascript',
  'react-ts',
  'backend-apis',
  'fullstack-deploy',
];

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  dailyGoalMinutes: number;
  targetFocus: TrackId;
  theme: ThemeMode;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface LessonProgressRecord {
  userId: string;
  lessonId: string;
  trackId: TrackId;
  status: LessonStatus;
  quizPassed: boolean;
  notes: string;
  updatedAt?: Timestamp;
}

export interface ProjectProgressRecord {
  userId: string;
  projectId: string;
  status: ProjectStatus;
  completedSteps: string[];
  repoUrl: string;
  updatedAt?: Timestamp;
}

export interface StudySessionRecord {
  id: string;
  userId: string;
  lessonId: string;
  trackId: TrackId;
  topicTitle: string;
  durationMinutes: number;
  sessionDate: string;
  note: string;
  createdAt?: Timestamp;
}

export interface ResourceLink {
  label: string;
  url: string;
  source: string;
}

export interface QuizQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface LessonDefinition {
  id: string;
  trackId: TrackId;
  order: number;
  title: string;
  summary: string;
  estimatedMinutes: number;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  keyPoints: string[];
  codeTitle: string;
  codeLanguage: string;
  codeSnippet: string;
  resources: ResourceLink[];
  quiz: QuizQuestion;
}

export interface TrackDefinition {
  id: TrackId;
  number: string;
  title: string;
  shortTitle: string;
  description: string;
  outcome: string;
}

export interface ProjectDefinition {
  id: string;
  trackId: TrackId;
  title: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  estimatedHours: number;
  summary: string;
  skills: string[];
  steps: { id: string; label: string }[];
}
