import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Circle, Clock } from 'lucide-react';
import { getDailyTip, getLessonsForTrack, LESSONS, TRACKS } from '../data/curriculum';
import { formatDuration, toLocalDateKey } from '../lib/dates';
import { LessonDefinition, LessonProgressRecord, LessonStatus, StudySessionRecord, TrackId } from '../types';

interface RoadmapViewProps {
  displayName: string;
  dailyGoalMinutes: number;
  selectedTrackId: TrackId;
  onSelectTrack: (trackId: TrackId) => void;
  lessonProgress: Record<string, LessonProgressRecord>;
  sessions: StudySessionRecord[];
  onOpenLesson: (lesson: LessonDefinition) => void;
  onQuickToggleStatus: (lesson: LessonDefinition, nextStatus: LessonStatus) => Promise<void>;
}

type StatusFilter = 'all' | LessonStatus;

const STATUS_LABELS: Record<LessonStatus, string> = {
  not_started: 'Not started',
  in_progress: 'In progress',
  completed: 'Completed',
};

export function RoadmapView({
  displayName,
  dailyGoalMinutes,
  selectedTrackId,
  onSelectTrack,
  lessonProgress,
  sessions,
  onOpenLesson,
  onQuickToggleStatus,
}: RoadmapViewProps) {
  const [filter, setFilter] = useState<StatusFilter>('all');
  const dailyTip = useMemo(() => getDailyTip(), []);

  const todayKey = toLocalDateKey();
  const minutesToday = useMemo(
    () =>
      sessions
        .filter((s) => s.sessionDate === todayKey)
        .reduce((sum, s) => sum + s.durationMinutes, 0),
    [sessions, todayKey],
  );
  const dailyGoalPct = Math.min(100, Math.round((minutesToday / Math.max(dailyGoalMinutes, 1)) * 100));

  const completedCount = useMemo(
    () => LESSONS.filter((l) => lessonProgress[l.id]?.status === 'completed').length,
    [lessonProgress],
  );
  const overallPct = Math.round((completedCount / LESSONS.length) * 100);

  const nextLesson = useMemo(() => {
    const inProgress = LESSONS.find((l) => lessonProgress[l.id]?.status === 'in_progress');
    if (inProgress) return inProgress;
    const firstIncomplete = LESSONS.find((l) => lessonProgress[l.id]?.status !== 'completed');
    return firstIncomplete ?? LESSONS[0];
  }, [lessonProgress]);

  const activeTrack = TRACKS.find((t) => t.id === selectedTrackId) ?? TRACKS[0];
  const trackLessons = useMemo(() => getLessonsForTrack(activeTrack.id), [activeTrack.id]);

  const visibleLessons = useMemo(() => {
    if (filter === 'all') return trackLessons;
    return trackLessons.filter((l) => (lessonProgress[l.id]?.status ?? 'not_started') === filter);
  }, [trackLessons, filter, lessonProgress]);

  const firstName = displayName.split(' ')[0] || 'there';

  return (
    <div className="space-y-8">
      {/* Top welcome + next lesson hero band */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="anim-fade-up card-lift lg:col-span-8 bg-white/95 dark:bg-[#131c24]/95 border border-slate-200 dark:border-[#22303c] rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-2">
            <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
              {completedCount === 0
                ? 'Ready to begin'
                : completedCount === LESSONS.length
                  ? 'Roadmap complete'
                  : 'Next up on your roadmap'}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white [text-wrap:balance]">
              {completedCount === 0
                ? `Welcome, ${firstName}. Start with HTML foundations.`
                : `Welcome back, ${firstName}.`}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-2xl leading-relaxed">
              {nextLesson.title} — {nextLesson.summary}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-100 dark:border-[#1e2a35]">
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              <span>{nextLesson.difficulty}</span>
              <span aria-hidden="true">·</span>
              <span>{nextLesson.estimatedMinutes} min read</span>
              <span aria-hidden="true">·</span>
              <span>
                {completedCount} of {LESSONS.length} lessons done ({overallPct}%)
              </span>
            </div>
            <button
              type="button"
              onClick={() => onOpenLesson(nextLesson)}
              className="btn-press group inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold whitespace-nowrap shrink-0 shadow-sm hover:shadow-md"
            >
              <span>{completedCount === 0 ? 'Start studying' : 'Continue lesson'}</span>
              <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
            </button>
          </div>
        </div>

        {/* Right summary: Daily goal + daily tip */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <div className="anim-fade-up anim-delay-1 card-lift bg-white/95 dark:bg-[#131c24]/95 border border-slate-200 dark:border-[#22303c] rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Today&apos;s goal</h2>
              <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                {formatDuration(minutesToday)} / {dailyGoalMinutes}m
              </span>
            </div>
            <div
              className="w-full h-2 rounded-full bg-slate-100 dark:bg-[#0b1117] overflow-hidden"
              role="progressbar"
              aria-valuenow={dailyGoalPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Daily study goal progress"
            >
              <div
                className="progress-shine h-full rounded-full bg-emerald-600 transition-[width] duration-500 ease-out"
                style={{ width: `${dailyGoalPct}%` }}
              />
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {minutesToday >= dailyGoalMinutes
                ? 'Daily goal reached. Great consistency.'
                : `${Math.max(1, dailyGoalMinutes - Math.round(minutesToday))} more min to hit today's target.`}
            </p>
          </div>

          <div className="anim-fade-up anim-delay-2 card-lift flex-1 bg-white/95 dark:bg-[#131c24]/95 border border-slate-200 dark:border-[#22303c] rounded-2xl p-5 space-y-2">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-medium text-emerald-700 dark:text-emerald-400">Daily tip</span>
              <span aria-hidden="true">·</span>
              <span>{dailyTip.track}</span>
            </div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{dailyTip.title}</h3>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {dailyTip.body}
            </p>
          </div>
        </div>
      </section>

      {/* Main track selector + lesson list */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Track sidebar */}
        <aside className="lg:col-span-4 space-y-3" aria-label="Learning tracks">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white px-1">
            Web Development Tracks
          </h2>
          <div className="anim-stagger space-y-2">
            {TRACKS.map((track) => {
              const items = getLessonsForTrack(track.id);
              const done = items.filter((l) => lessonProgress[l.id]?.status === 'completed').length;
              const pct = Math.round((done / items.length) * 100);
              const isSelected = track.id === activeTrack.id;

              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => onSelectTrack(track.id)}
                  className={`card-lift w-full text-left rounded-xl p-4 border transition-colors ${
                    isSelected
                      ? 'bg-white/95 dark:bg-[#131c24]/95 border-emerald-600 dark:border-emerald-500 shadow-sm'
                      : 'bg-white/85 dark:bg-[#101820]/90 border-slate-200 dark:border-[#22303c] hover:border-slate-300 dark:hover:border-[#324656]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-xs text-emerald-700 dark:text-emerald-400 tabular-nums">
                        {track.number}
                      </p>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5 truncate">
                        {track.title}
                      </h3>
                    </div>
                    <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                      {done}/{items.length}
                    </span>
                  </div>
                  <div className="mt-3 w-full h-1.5 rounded-full bg-slate-100 dark:bg-[#0b1117] overflow-hidden">
                    <div
                      className="progress-shine h-full rounded-full bg-emerald-600 transition-[width] duration-500 ease-out"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Active track lesson list */}
        <div className="lg:col-span-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-[#22303c] pb-5">
            <div className="space-y-1">
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                Track {activeTrack.number}
              </p>
              <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                {activeTrack.title}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 max-w-xl">
                {activeTrack.description}
              </p>
            </div>

            {/* Interactive filter tabs */}
            <div
              className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#131c24] shrink-0 self-start sm:self-auto"
              role="group"
              aria-label="Filter lessons by status"
            >
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'in_progress', label: 'In progress' },
                  { id: 'completed', label: 'Done' },
                  { id: 'not_started', label: 'Up next' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    filter === tab.id
                      ? 'bg-white dark:bg-[#1f2d3a] text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {visibleLessons.length === 0 ? (
            <div className="bg-white dark:bg-[#131c24] border border-slate-200 dark:border-[#22303c] rounded-xl p-8 text-center space-y-2">
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                No lessons match this filter
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Try switching back to All lessons in this track.
              </p>
              <button
                type="button"
                onClick={() => setFilter('all')}
                className="mt-2 px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-[#2a3b4a] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1a2530]"
              >
                Show all lessons
              </button>
            </div>
          ) : (
            <ol
              key={`${activeTrack.id}-${filter}`}
              className="anim-stagger anim-slide-right divide-y divide-slate-200 dark:divide-[#22303c] bg-white/95 dark:bg-[#131c24]/95 border border-slate-200 dark:border-[#22303c] rounded-2xl overflow-hidden"
            >
              {visibleLessons.map((lesson) => {
                const record = lessonProgress[lesson.id];
                const status: LessonStatus = record?.status ?? 'not_started';
                const isDone = status === 'completed';

                return (
                  <li
                    key={lesson.id}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-emerald-50/40 dark:hover:bg-[#17222c] transition-colors"
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => onQuickToggleStatus(lesson, isDone ? 'not_started' : 'completed')}
                        aria-label={isDone ? `Mark ${lesson.title} as not started` : `Mark ${lesson.title} as completed`}
                        className={`mt-0.5 shrink-0 text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-400 transition-transform duration-200 hover:scale-110 active:scale-90 ${
                          isDone ? 'anim-celebrate' : ''
                        }`}
                      >
                        {isDone ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                        ) : status === 'in_progress' ? (
                          <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                        ) : (
                          <Circle className="w-5 h-5" />
                        )}
                      </button>

                      <div className="min-w-0 space-y-1">
                        <button
                          type="button"
                          onClick={() => onOpenLesson(lesson)}
                          className="text-left font-semibold text-sm sm:text-base text-slate-900 dark:text-white hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors"
                        >
                          {String(lesson.order).padStart(2, '0')}. {lesson.title}
                        </button>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                          {lesson.summary}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 pt-0.5 tabular-nums">
                          <span>{STATUS_LABELS[status]}</span>
                          <span aria-hidden="true">·</span>
                          <span>{lesson.estimatedMinutes} min</span>
                          <span aria-hidden="true">·</span>
                          <span>{lesson.difficulty}</span>
                          {record?.quizPassed && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                                Quiz passed
                              </span>
                            </>
                          )}
                          {record?.notes && record.notes.trim().length > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>Notes saved</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenLesson(lesson)}
                      className="self-start sm:self-center px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-[#2a3b4a] text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-[#1f2d3a] transition-colors whitespace-nowrap shrink-0"
                    >
                      {isDone ? 'Review' : 'Study'}
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </section>
    </div>
  );
}
