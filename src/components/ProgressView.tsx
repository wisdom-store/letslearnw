import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Plus, Trash2 } from 'lucide-react';
import { getLessonsForTrack, getTrackById, LESSONS, PROJECTS, TRACKS } from '../data/curriculum';
import {
  buildActivityWeeks,
  buildDailySeries,
  calculateStreak,
  formatDuration,
  formatShortDate,
  toLocalDateKey,
} from '../lib/dates';
import {
  LessonProgressRecord,
  ProjectProgressRecord,
  SCHEMA_LIMITS,
  StudySessionRecord,
  ThemeMode,
  TrackId,
} from '../types';

interface ProgressViewProps {
  theme: ThemeMode;
  dailyGoalMinutes: number;
  lessonProgress: Record<string, LessonProgressRecord>;
  projectProgress: Record<string, ProjectProgressRecord>;
  sessions: StudySessionRecord[];
  onLogSession: (input: {
    lessonId: string;
    trackId: TrackId;
    topicTitle: string;
    durationMinutes: number;
    sessionDate: string;
    note: string;
  }) => Promise<void>;
  onDeleteSession: (sessionId: string) => Promise<void>;
}

export function ProgressView({
  theme,
  dailyGoalMinutes,
  lessonProgress,
  projectProgress,
  sessions,
  onLogSession,
  onDeleteSession,
}: ProgressViewProps) {
  const [range, setRange] = useState<7 | 30>(7);
  const [trackId, setTrackId] = useState<TrackId>('html-foundations');
  const [topicTitle, setTopicTitle] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [sessionDate, setSessionDate] = useState(toLocalDateKey());
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formMsg, setFormMsg] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const totalMinutes = useMemo(
    () => sessions.reduce((sum, s) => sum + s.durationMinutes, 0),
    [sessions],
  );
  const streak = useMemo(() => calculateStreak(sessions), [sessions]);
  const completedLessons = useMemo(
    () => LESSONS.filter((l) => lessonProgress[l.id]?.status === 'completed').length,
    [lessonProgress],
  );
  const shippedProjects = useMemo(
    () => PROJECTS.filter((p) => projectProgress[p.id]?.status === 'shipped').length,
    [projectProgress],
  );

  const dailySeries = useMemo(() => buildDailySeries(sessions, range), [sessions, range]);
  const activityWeeks = useMemo(() => buildActivityWeeks(sessions, 12), [sessions]);

  const trackBreakdown = useMemo(
    () =>
      TRACKS.map((track) => {
        const items = getLessonsForTrack(track.id);
        const done = items.filter((l) => lessonProgress[l.id]?.status === 'completed').length;
        const minutes = sessions
          .filter((s) => s.trackId === track.id)
          .reduce((sum, s) => sum + s.durationMinutes, 0);
        return {
          id: track.id,
          number: track.number,
          title: track.title,
          done,
          total: items.length,
          pct: Math.round((done / items.length) * 100),
          minutes,
        };
      }),
    [lessonProgress, sessions],
  );

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormMsg(null);
    const title = topicTitle.trim();
    if (!title) {
      setFormMsg('Please enter what you studied.');
      return;
    }
    setSubmitting(true);
    try {
      await onLogSession({
        lessonId: '',
        trackId,
        topicTitle: title.slice(0, SCHEMA_LIMITS.TOPIC_TITLE_MAX),
        durationMinutes: Math.max(1, Math.min(720, Math.round(durationMinutes))),
        sessionDate,
        note: note.trim().slice(0, SCHEMA_LIMITS.SESSION_NOTE_MAX),
      });
      setTopicTitle('');
      setNote('');
      setDurationMinutes(30);
      setFormMsg('Study session logged.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await onDeleteSession(id);
    } finally {
      setDeletingId(null);
    }
  };

  const gridStroke = theme === 'dark' ? '#22303c' : '#e2e8f0';
  const tickFill = theme === 'dark' ? '#94a3b8' : '#64748b';
  const barFill = theme === 'dark' ? '#22c55e' : '#16a34a';

  const getCellClass = (minutes: number, future: boolean): string => {
    if (future) return 'bg-transparent border border-dashed border-slate-200 dark:border-[#1e2a35]';
    if (minutes <= 0) return 'bg-slate-100 dark:bg-[#1a2530]';
    if (minutes < dailyGoalMinutes * 0.5) return 'bg-emerald-200 dark:bg-emerald-900/70';
    if (minutes < dailyGoalMinutes) return 'bg-emerald-400 dark:bg-emerald-700';
    return 'bg-emerald-600 dark:bg-emerald-500';
  };

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Progress over time
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Review your study consistency, track mastery across all six learning paths, and log offline sessions.
        </p>
      </header>

      {/* 4-column Summary Strip */}
      <section className="anim-stagger grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total study time', value: formatDuration(totalMinutes), sub: `${sessions.length} logged sessions` },
          { label: 'Lessons completed', value: `${completedLessons} / ${LESSONS.length}`, sub: `${Math.round((completedLessons / LESSONS.length) * 100)}% of roadmap` },
          { label: 'Current streak', value: `${streak} ${streak === 1 ? 'day' : 'days'}`, sub: streak > 0 ? 'Keep the momentum going' : 'Log a session today to start' },
          { label: 'Projects shipped', value: `${shippedProjects} / ${PROJECTS.length}`, sub: 'Portfolio milestones' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="card-lift bg-white/95 dark:bg-[#131c24]/95 border border-slate-200 dark:border-[#22303c] rounded-2xl p-5 space-y-1"
          >
            <p className="text-xs text-slate-500 dark:text-slate-400">{stat.label}</p>
            <p className="font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
              {stat.value}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{stat.sub}</p>
          </div>
        ))}
      </section>

      {/* Study Time Chart + Track Mastery */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="anim-fade-up anim-delay-1 lg:col-span-7 bg-white/95 dark:bg-[#131c24]/95 border border-slate-200 dark:border-[#22303c] rounded-2xl p-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Study minutes per day
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                Daily goal: {dailyGoalMinutes} min
              </p>
            </div>
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0b1117]">
              {([7, 30] as const).map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setRange(days)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    range === days
                      ? 'bg-white dark:bg-[#1f2d3a] text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Last {days} days
                </button>
              ))}
            </div>
          </div>

          <div key={range} className="anim-fade-in h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailySeries} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: tickFill, fontSize: 11 }}
                  axisLine={{ stroke: gridStroke }}
                  tickLine={false}
                  interval={range === 30 ? 4 : 0}
                />
                <YAxis
                  tick={{ fill: tickFill, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                  unit="m"
                />
                <Tooltip
                  cursor={{ fill: theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)' }}
                  contentStyle={{
                    backgroundColor: theme === 'dark' ? '#0b1117' : '#ffffff',
                    borderColor: theme === 'dark' ? '#22303c' : '#e2e8f0',
                    borderRadius: '10px',
                    fontSize: '12px',
                    color: theme === 'dark' ? '#f1f5f9' : '#0f172a',
                  }}
                  formatter={(value: unknown) => [`${String(value)} min`, 'Studied']}
                />
                <Bar dataKey="minutes" fill={barFill} radius={[6, 6, 0, 0]} maxBarSize={38} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Track Mastery */}
        <div className="anim-fade-up anim-delay-2 lg:col-span-5 bg-white/95 dark:bg-[#131c24]/95 border border-slate-200 dark:border-[#22303c] rounded-2xl p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Track mastery
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Completed lessons and logged time per track.
            </p>
          </div>

          <ul className="space-y-4">
            {trackBreakdown.map((item) => (
              <li key={item.id} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                    {item.number}. {item.title}
                  </span>
                  <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                    {item.done}/{item.total} · {formatDuration(item.minutes)}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-[#0b1117] overflow-hidden">
                  <div
                    className="progress-shine h-full rounded-full bg-emerald-600 transition-[width] duration-500 ease-out"
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 12-week Activity Calendar */}
      <section className="bg-white dark:bg-[#131c24] border border-slate-200 dark:border-[#22303c] rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              12-week study calendar
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Every square represents a day of study relative to your {dailyGoalMinutes} min daily goal.
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <span>Less</span>
            <span className="w-3 h-3 rounded-sm bg-slate-100 dark:bg-[#1a2530]" aria-hidden="true" />
            <span className="w-3 h-3 rounded-sm bg-emerald-200 dark:bg-emerald-900/70" aria-hidden="true" />
            <span className="w-3 h-3 rounded-sm bg-emerald-400 dark:bg-emerald-700" aria-hidden="true" />
            <span className="w-3 h-3 rounded-sm bg-emerald-600 dark:bg-emerald-500" aria-hidden="true" />
            <span>More</span>
          </div>
        </div>

        <div className="overflow-x-auto pb-1">
          <div className="inline-flex gap-1.5" role="img" aria-label="12-week study activity heatmap">
            {activityWeeks.map((week, wIdx) => (
              <div key={wIdx} className="flex flex-col gap-1.5">
                {week.map((day) => (
                  <div
                    key={day.dateKey}
                    title={day.future ? day.label : `${day.label}: ${day.minutes} min studied`}
                    className={`w-4 h-4 sm:w-5 sm:h-5 rounded-[4px] transition-transform duration-150 hover:scale-125 ${getCellClass(day.minutes, day.future)}`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Manual Study Logger + Recent Sessions Table */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleManualSubmit}
          className="lg:col-span-4 bg-white dark:bg-[#131c24] border border-slate-200 dark:border-[#22303c] rounded-2xl p-6 space-y-4"
        >
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Log a study session
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Studied offline or practiced in your editor? Record it here.
            </p>
          </div>

          <div>
            <label htmlFor="log-track" className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Track
            </label>
            <select
              id="log-track"
              value={trackId}
              onChange={(e) => setTrackId(e.target.value as TrackId)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-[#2a3b4a] bg-white dark:bg-[#0b1117] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              {TRACKS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.number}. {t.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="log-topic" className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Topic practiced
            </label>
            <input
              id="log-topic"
              type="text"
              maxLength={SCHEMA_LIMITS.TOPIC_TITLE_MAX}
              value={topicTitle}
              onChange={(e) => setTopicTitle(e.target.value)}
              placeholder="e.g. Built Flexbox navbar"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-[#2a3b4a] bg-white dark:bg-[#0b1117] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="log-duration" className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Minutes
              </label>
              <input
                id="log-duration"
                type="number"
                min={1}
                max={720}
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-[#2a3b4a] bg-white dark:bg-[#0b1117] text-slate-900 dark:text-slate-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
                required
              />
            </div>
            <div>
              <label htmlFor="log-date" className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1.5">
                Date
              </label>
              <input
                id="log-date"
                type="date"
                value={sessionDate}
                max={toLocalDateKey()}
                onChange={(e) => setSessionDate(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-[#2a3b4a] bg-white dark:bg-[#0b1117] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="log-note" className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Short reflection (optional)
            </label>
            <textarea
              id="log-note"
              rows={2}
              maxLength={SCHEMA_LIMITS.SESSION_NOTE_MAX}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="What clicked today?"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-[#2a3b4a] bg-white dark:bg-[#0b1117] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600 resize-none"
            />
          </div>

          {formMsg && (
            <p className="text-xs text-emerald-700 dark:text-emerald-400">{formMsg}</p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors disabled:opacity-60"
          >
            <Plus className="w-4 h-4" />
            <span>{submitting ? 'Saving...' : 'Add study session'}</span>
          </button>
        </form>

        {/* Session History Table */}
        <div className="lg:col-span-8 bg-white dark:bg-[#131c24] border border-slate-200 dark:border-[#22303c] rounded-2xl overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-200 dark:border-[#22303c] flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Recent study sessions
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {sessions.length} total
            </span>
          </div>

          {sessions.length === 0 ? (
            <div className="p-8 text-center space-y-1.5">
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                No study sessions recorded yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Use the Focus Timer inside any lesson or add your first session using the form.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 dark:border-[#22303c] bg-slate-50/70 dark:bg-[#0f1720] text-xs font-medium text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="px-6 py-3">Date</th>
                    <th className="px-6 py-3">Topic</th>
                    <th className="px-6 py-3">Track</th>
                    <th className="px-6 py-3 text-right">Duration</th>
                    <th className="px-6 py-3 text-right">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#1e2a35]">
                  {sessions.slice(0, 25).map((s) => {
                    const tr = getTrackById(s.trackId);
                    return (
                      <tr key={s.id} className="hover:bg-slate-50/60 dark:hover:bg-[#17222c] transition-colors">
                        <td className="px-6 py-3.5 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                          {formatShortDate(s.sessionDate)}
                        </td>
                        <td className="px-6 py-3.5">
                          <p className="font-medium text-slate-900 dark:text-slate-100">{s.topicTitle}</p>
                          {s.note && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                              {s.note}
                            </p>
                          )}
                        </td>
                        <td className="px-6 py-3.5 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {tr.shortTitle}
                        </td>
                        <td className="px-6 py-3.5 text-right font-mono text-xs text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
                          {s.durationMinutes}m
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          <button
                            type="button"
                            disabled={deletingId === s.id}
                            onClick={() => handleDelete(s.id)}
                            aria-label={`Delete session ${s.topicTitle}`}
                            className="inline-flex items-center justify-center p-1.5 rounded-md text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-colors disabled:opacity-40"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
