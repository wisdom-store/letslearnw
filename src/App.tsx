import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { Box } from 'lucide-react';
import { LESSONS } from './data/curriculum';
import { auth } from './lib/firebase';
import {
  createStudySession,
  deleteStudySession,
  ensureUserProfile,
  fetchAllLessonProgress,
  fetchAllProjectProgress,
  fetchStudySessions,
  saveLessonProgress,
  saveProjectProgress,
  updateUserProfile,
} from './lib/storage';
import {
  AppView,
  LessonDefinition,
  LessonProgressRecord,
  LessonStatus,
  ProjectDefinition,
  ProjectProgressRecord,
  ProjectStatus,
  StudySessionRecord,
  ThemeMode,
  TrackId,
  UserProfile,
} from './types';
import { AccountModal } from './components/AccountModal';
import { AuthScreen } from './components/AuthScreen';
import { CameraPreset, DevSceneCanvas } from './components/DevSceneCanvas';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ProgressView } from './components/ProgressView';
import { ProjectsView } from './components/ProjectsView';
import { RoadmapView } from './components/RoadmapView';
import { SceneControlDock } from './components/SceneControlDock';
import { StudyDeskView } from './components/StudyDeskView';
import { TutorHubView } from './components/ai/TutorHubView';
import { WhatsAppChannelButton } from './components/WhatsAppChannelButton';

function getInitialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem('lets-learn-theme');
    return saved === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function LetsLearnApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);

  const [view, setView] = useState<AppView>('roadmap');
  const [selectedTrackId, setSelectedTrackId] = useState<TrackId>('html-foundations');
  const [activeLessonId, setActiveLessonId] = useState<string>(LESSONS[0].id);

  const [lessonProgress, setLessonProgress] = useState<Record<string, LessonProgressRecord>>({});
  const [projectProgress, setProjectProgress] = useState<Record<string, ProjectProgressRecord>>({});
  const [sessions, setSessions] = useState<StudySessionRecord[]>([]);

  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [showAccount, setShowAccount] = useState(false);

  // Interactive Three.js 3D showcase mode (signed-in only)
  const [sceneMode, setSceneMode] = useState(false);
  const [explode, setExplode] = useState(0);
  const [spinSpeed, setSpinSpeed] = useState(1);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('hero');
  const [presetVersion, setPresetVersion] = useState(0);

  const pendingDisplayNameRef = useRef<string | undefined>(undefined);

  // Sync Tailwind v4 .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('lets-learn-theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setProfile(null);
        setLessonProgress({});
        setProjectProgress({});
        setSessions([]);
        setView('roadmap');
        setShowAccount(false);
        setSceneMode(false);
      }
    });
    return unsubscribe;
  }, []);

  // Load learner profile and progress once authenticated
  useEffect(() => {
    if (!authReady || !user) return;
    let cancelled = false;

    const loadAll = async () => {
      setLoadingData(true);
      setDataError(null);
      try {
        const userProfile = await ensureUserProfile(
          user,
          pendingDisplayNameRef.current,
          getInitialTheme(),
        );
        pendingDisplayNameRef.current = undefined;

        const [lessonsMap, projectsMap, sessionList] = await Promise.all([
          fetchAllLessonProgress(user.uid),
          fetchAllProjectProgress(user.uid),
          fetchStudySessions(user.uid),
        ]);

        if (cancelled) return;
        setProfile(userProfile);
        setTheme(userProfile.theme);
        setSelectedTrackId(userProfile.targetFocus);
        setLessonProgress(lessonsMap);
        setProjectProgress(projectsMap);
        setSessions(sessionList);
      } catch (err) {
        if (cancelled) return;
        setDataError(
          err instanceof Error ? err.message : 'Unable to load your saved progress right now.',
        );
      } finally {
        if (!cancelled) setLoadingData(false);
      }
    };

    void loadAll();
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: ThemeMode = prev === 'dark' ? 'light' : 'dark';
      if (user) {
        void updateUserProfile(user.uid, { theme: next });
        setProfile((cur) => (cur ? { ...cur, theme: next } : cur));
      }
      return next;
    });
  }, [user]);

  const handleOpenLesson = useCallback((lesson: LessonDefinition) => {
    setSelectedTrackId(lesson.trackId);
    setActiveLessonId(lesson.id);
    setView('study');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSaveLessonProgress = useCallback(
    async (
      lesson: LessonDefinition,
      updates: Partial<{ status: LessonStatus; quizPassed: boolean; notes: string }>,
    ) => {
      if (!user) return;
      const existing = lessonProgress[lesson.id];
      const saved = await saveLessonProgress(user.uid, lesson.id, lesson.trackId, existing, updates);
      setLessonProgress((prev) => ({ ...prev, [lesson.id]: saved }));
    },
    [user, lessonProgress],
  );

  const handleQuickToggleStatus = useCallback(
    async (lesson: LessonDefinition, nextStatus: LessonStatus) => {
      await handleSaveLessonProgress(lesson, { status: nextStatus });
    },
    [handleSaveLessonProgress],
  );

  const handleSaveProject = useCallback(
    async (
      project: ProjectDefinition,
      updates: Partial<{ status: ProjectStatus; completedSteps: string[]; repoUrl: string }>,
    ) => {
      if (!user) return;
      const existing = projectProgress[project.id];
      const saved = await saveProjectProgress(user.uid, project.id, existing, updates);
      setProjectProgress((prev) => ({ ...prev, [project.id]: saved }));
    },
    [user, projectProgress],
  );

  const handleLogSession = useCallback(
    async (input: {
      lessonId: string;
      trackId: TrackId;
      topicTitle: string;
      durationMinutes: number;
      sessionDate: string;
      note: string;
    }) => {
      if (!user) return;
      const created = await createStudySession(user.uid, input);
      setSessions((prev) => [created, ...prev]);
    },
    [user],
  );

  const handleDeleteSession = useCallback(
    async (sessionId: string) => {
      if (!user) return;
      await deleteStudySession(user.uid, sessionId);
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    },
    [user],
  );

  const handleSaveAccount = useCallback(
    async (patch: {
      displayName: string;
      dailyGoalMinutes: number;
      targetFocus: TrackId;
      theme: ThemeMode;
    }) => {
      if (!user) return;
      await updateUserProfile(user.uid, patch);
      setProfile((prev) => (prev ? { ...prev, ...patch } : prev));
      setTheme(patch.theme);
      setSelectedTrackId(patch.targetFocus);
    },
    [user],
  );

  const handleSignOut = useCallback(async () => {
    await signOut(auth);
  }, []);

  // Auth loading gate
  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#0b1117]">
        <p className="text-sm text-slate-500 dark:text-slate-400">Loading Let&apos;s Learn...</p>
      </div>
    );
  }

  // Index route is always Log In & Create Account when signed out (no extra UI over the animated 3D backdrop)
  if (!user) {
    return (
      <div className="relative min-h-screen bg-slate-100 dark:bg-[#0b1117]">
        <DevSceneCanvas
          theme={theme}
          interactive={false}
          explode={0}
          spinSpeed={0.9}
          cameraPreset="hero"
          presetVersion={0}
        />
        <AuthScreen
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onAuthDisplayName={(name) => {
            pendingDisplayNameRef.current = name;
          }}
        />
        <WhatsAppChannelButton />
      </div>
    );
  }

  const activeLesson = LESSONS.find((l) => l.id === activeLessonId) ?? LESSONS[0];
  const displayName = profile?.displayName || user.displayName || user.email?.split('@')[0] || 'Learner';
  const dailyGoalMinutes = profile?.dailyGoalMinutes ?? 30;

  return (
    <div className="relative min-h-screen bg-slate-100 dark:bg-[#0b1117] text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Persistent Three.js WebGL canvas behind the workspace and interactive in 3D view */}
      <DevSceneCanvas
        theme={theme}
        interactive={sceneMode}
        explode={explode}
        spinSpeed={spinSpeed}
        cameraPreset={cameraPreset}
        presetVersion={presetVersion}
      />

      {sceneMode ? (
        <SceneControlDock
          explode={explode}
          spinSpeed={spinSpeed}
          cameraPreset={cameraPreset}
          onChangeExplode={setExplode}
          onChangeSpinSpeed={setSpinSpeed}
          onSelectPreset={(preset) => {
            setCameraPreset(preset);
            setPresetVersion((v) => v + 1);
          }}
          onExit={() => setSceneMode(false)}
        />
      ) : (
        <div className="relative z-10 flex flex-col min-h-screen">
      {/* Strict 3-Zone Top Bar Contract (solid rgba surface, no backdrop-filter over WebGL) */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#0b1117]/95 border-b border-slate-200 dark:border-[#22303c]">
        <div className="w-full max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark (single text element) */}
          <button
            type="button"
            onClick={() => setView('roadmap')}
            className="btn-press font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            Let&apos;s Learn
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="flex items-center gap-5 sm:gap-7 overflow-x-auto" aria-label="Primary navigation">
            {(
              [
                { id: 'roadmap', label: 'Roadmap' },
                { id: 'study', label: 'Study Desk' },
                { id: 'progress', label: 'Progress' },
                { id: 'projects', label: 'Projects' },
                { id: 'tutor', label: 'Tutor' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-all duration-200 hover:-translate-y-0.5 ${
                  view === item.id
                    ? 'border-emerald-600 text-slate-900 dark:text-white'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 primary action (Account / Profile) */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setShowAccount(true)}
              className="btn-press px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 whitespace-nowrap shrink-0 max-w-[140px] truncate"
            >
              {displayName.split(' ')[0]}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-6 py-8">
        {loadingData ? (
          <div className="py-20 text-center space-y-2">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Loading your study workspace...
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Syncing your roadmap, notes, and study history.
            </p>
          </div>
        ) : dataError ? (
          <div className="max-w-lg mx-auto my-12 bg-white dark:bg-[#131c24] border border-red-200 dark:border-red-900/60 rounded-2xl p-6 space-y-3">
            <h1 className="text-base font-semibold text-red-700 dark:text-red-300">
              Could not load your saved data
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {dataError}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-slate-900 dark:bg-emerald-600 text-white"
            >
              Try again
            </button>
          </div>
        ) : (
          <div key={view} className="anim-fade-up">
            {view === 'roadmap' && (
              <RoadmapView
                displayName={displayName}
                dailyGoalMinutes={dailyGoalMinutes}
                selectedTrackId={selectedTrackId}
                onSelectTrack={setSelectedTrackId}
                lessonProgress={lessonProgress}
                sessions={sessions}
                onOpenLesson={handleOpenLesson}
                onQuickToggleStatus={handleQuickToggleStatus}
              />
            )}

            {view === 'study' && (
              <StudyDeskView
                lesson={activeLesson}
                record={lessonProgress[activeLesson.id]}
                onBackToRoadmap={() => setView('roadmap')}
                onSelectLesson={handleOpenLesson}
                onSaveProgress={handleSaveLessonProgress}
                onLogTimerSession={handleLogSession}
              />
            )}

            {view === 'progress' && (
              <ProgressView
                theme={theme}
                dailyGoalMinutes={dailyGoalMinutes}
                lessonProgress={lessonProgress}
                projectProgress={projectProgress}
                sessions={sessions}
                onLogSession={handleLogSession}
                onDeleteSession={handleDeleteSession}
              />
            )}

            {view === 'projects' && (
              <ProjectsView
                projectProgress={projectProgress}
                onSaveProject={handleSaveProject}
              />
            )}

            {view === 'tutor' && (
              <TutorHubView
                activeLessonTitle={activeLesson.title}
                onAppendToLessonNotes={async (transcript) => {
                  const existingNotes = lessonProgress[activeLesson.id]?.notes ?? '';
                  const combined = existingNotes
                    ? `${existingNotes}\n\n${transcript}`
                    : transcript;
                  await handleSaveLessonProgress(activeLesson, {
                    notes: combined.slice(0, 5000),
                    status:
                      (lessonProgress[activeLesson.id]?.status ?? 'not_started') === 'not_started'
                        ? 'in_progress'
                        : lessonProgress[activeLesson.id]?.status,
                  });
                }}
              />
            )}
          </div>
        )}
      </main>

      <footer className="w-full max-w-6xl mx-auto px-6 pt-6 pb-20 sm:pb-6 sm:pr-44 border-t border-slate-200 dark:border-[#22303c] flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-4">
          <span>Let&apos;s Learn · Web Development Road</span>
          <button
            type="button"
            onClick={() => setSceneMode(true)}
            className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 hover:underline transition-colors"
          >
            <Box className="w-3.5 h-3.5" />
            <span>Explore 3D View</span>
          </button>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="hover:text-slate-900 dark:hover:text-white transition-colors"
        >
          Sign out
        </button>
      </footer>
        </div>
      )}

      {showAccount && profile && (
        <AccountModal
          profile={profile}
          theme={theme}
          onClose={() => setShowAccount(false)}
          onSave={handleSaveAccount}
          onSignOut={handleSignOut}
        />
      )}

      {!sceneMode && <WhatsAppChannelButton />}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LetsLearnApp />
    </ErrorBoundary>
  );
}
