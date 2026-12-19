import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Save,
  Square,
} from 'lucide-react';
import { getLessonsForTrack, getTrackById, LESSONS } from '../data/curriculum';
import { fileToBase64, transcribeAudio } from '../lib/aiApi';
import { toLocalDateKey } from '../lib/dates';
import { LessonDefinition, LessonProgressRecord, LessonStatus, SCHEMA_LIMITS } from '../types';

interface StudyDeskViewProps {
  lesson: LessonDefinition;
  record: LessonProgressRecord | undefined;
  onBackToRoadmap: () => void;
  onSelectLesson: (lesson: LessonDefinition) => void;
  onSaveProgress: (
    lesson: LessonDefinition,
    updates: Partial<{ status: LessonStatus; quizPassed: boolean; notes: string }>,
  ) => Promise<void>;
  onLogTimerSession: (input: {
    lessonId: string;
    trackId: LessonDefinition['trackId'];
    topicTitle: string;
    durationMinutes: number;
    sessionDate: string;
    note: string;
  }) => Promise<void>;
}

const TIMER_PRESETS = [
  { id: '25', label: '25 min', seconds: 25 * 60 },
  { id: '45', label: '45 min', seconds: 45 * 60 },
  { id: 'stopwatch', label: 'Stopwatch', seconds: 0 },
] as const;

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function StudyDeskView({
  lesson,
  record,
  onBackToRoadmap,
  onSelectLesson,
  onSaveProgress,
  onLogTimerSession,
}: StudyDeskViewProps) {
  const track = getTrackById(lesson.trackId);
  const siblings = getLessonsForTrack(lesson.trackId);
  const currentIdx = LESSONS.findIndex((l) => l.id === lesson.id);
  const prevLesson = currentIdx > 0 ? LESSONS[currentIdx - 1] : null;
  const nextLesson = currentIdx < LESSONS.length - 1 ? LESSONS[currentIdx + 1] : null;

  const status: LessonStatus = record?.status ?? 'not_started';

  // Notes state
  const [notesDraft, setNotesDraft] = useState(record?.notes ?? '');
  const [savingNotes, setSavingNotes] = useState(false);
  const [notesFeedback, setNotesFeedback] = useState<string | null>(null);
  const [dictating, setDictating] = useState(false);
  const [transcribingNote, setTranscribingNote] = useState(false);
  const noteRecorderRef = useRef<MediaRecorder | null>(null);
  const noteStreamRef = useRef<MediaStream | null>(null);
  const noteChunksRef = useRef<BlobPart[]>([]);

  // Quiz state
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  // Code copy state
  const [copied, setCopied] = useState(false);

  // Focus timer state
  const [mode, setMode] = useState<'25' | '45' | 'stopwatch'>('25');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const [savingSession, setSavingSession] = useState(false);
  const [sessionFeedback, setSessionFeedback] = useState<string | null>(null);

  useEffect(() => {
    setNotesDraft(record?.notes ?? '');
    setNotesFeedback(null);
    setSelectedOption(null);
    setQuizSubmitted(false);
    setSessionFeedback(null);
  }, [lesson.id, record?.notes]);

  useEffect(() => {
    if (!running) return;
    const preset = TIMER_PRESETS.find((p) => p.id === mode);
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => {
        const next = prev + 1;
        if (preset && preset.seconds > 0 && next >= preset.seconds) {
          setRunning(false);
          return preset.seconds;
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, mode]);

  const activePreset = TIMER_PRESETS.find((p) => p.id === mode) ?? TIMER_PRESETS[0];
  const displaySeconds =
    activePreset.seconds > 0 ? Math.max(0, activePreset.seconds - elapsedSeconds) : elapsedSeconds;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(lesson.codeSnippet);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  useEffect(() => {
    return () => {
      noteRecorderRef.current?.stop();
      noteStreamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const handleToggleDictation = async () => {
    if (dictating) {
      if (noteRecorderRef.current && noteRecorderRef.current.state !== 'inactive') {
        noteRecorderRef.current.stop();
      }
      return;
    }
    setNotesFeedback(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setNotesFeedback('Microphone recording is not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      noteStreamRef.current = stream;
      noteChunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      noteRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) noteChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const mime = (recorder.mimeType || 'audio/webm').split(';')[0];
        const blob = new Blob(noteChunksRef.current, { type: mime });
        setDictating(false);
        if (blob.size === 0) return;
        setTranscribingNote(true);
        void fileToBase64(blob)
          .then((audioBase64) => transcribeAudio({ audioBase64, mimeType: mime }))
          .then(({ transcript }) => {
            if (!transcript) {
              setNotesFeedback('No speech detected in that recording.');
              return;
            }
            setNotesDraft((prev) =>
              (prev ? `${prev}\n\n${transcript}` : transcript).slice(0, SCHEMA_LIMITS.NOTES_MAX),
            );
            setNotesFeedback('Voice note added. Click Save notes to store it.');
          })
          .catch((err) => {
            setNotesFeedback(err instanceof Error ? err.message : 'Transcription failed.');
          })
          .finally(() => setTranscribingNote(false));
      };
      setDictating(true);
      recorder.start();
    } catch {
      setNotesFeedback('Microphone permission denied.');
    }
  };

  const handleSaveNotes = async () => {
    setSavingNotes(true);
    setNotesFeedback(null);
    try {
      await onSaveProgress(lesson, {
        notes: notesDraft.slice(0, SCHEMA_LIMITS.NOTES_MAX),
        status: status === 'not_started' ? 'in_progress' : status,
      });
      setNotesFeedback('Notes saved to your account.');
    } finally {
      setSavingNotes(false);
    }
  };

  const handleStatusChange = async (nextStatus: LessonStatus) => {
    await onSaveProgress(lesson, { status: nextStatus });
  };

  const handleCheckQuiz = async () => {
    if (selectedOption === null) return;
    setQuizSubmitted(true);
    if (selectedOption === lesson.quiz.correctIndex) {
      await onSaveProgress(lesson, {
        quizPassed: true,
        status: status === 'not_started' ? 'in_progress' : status,
      });
    }
  };

  const handleSaveTimerSession = async () => {
    const minutes = Math.max(1, Math.round(elapsedSeconds / 60));
    setSavingSession(true);
    setSessionFeedback(null);
    setRunning(false);
    try {
      await onLogTimerSession({
        lessonId: lesson.id,
        trackId: lesson.trackId,
        topicTitle: lesson.title,
        durationMinutes: minutes,
        sessionDate: toLocalDateKey(),
        note: `Focused study on ${track.shortTitle}: ${lesson.title}`,
      });
      if (status === 'not_started') {
        await onSaveProgress(lesson, { status: 'in_progress' });
      }
      setElapsedSeconds(0);
      setSessionFeedback(`Logged ${minutes} min to your progress history.`);
    } finally {
      setSavingSession(false);
    }
  };

  const isQuizCorrect = quizSubmitted && selectedOption === lesson.quiz.correctIndex;

  return (
    <div className="space-y-6">
      {/* Breadcrumb bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToRoadmap}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to roadmap</span>
        </button>

        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>{track.title}</span>
          <span aria-hidden="true">·</span>
          <span>Lesson {lesson.order} of {siblings.length}</span>
        </div>
      </div>

      {/* 2-Zone Sandbox Layout (65% Lesson Stage / 35% Timer & Notes Deck) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Zone: Lesson Reader & Quiz */}
        <article className="anim-fade-up lg:col-span-8 space-y-6">
          <div className="bg-white/95 dark:bg-[#131c24]/95 border border-slate-200 dark:border-[#22303c] rounded-2xl p-6 sm:p-8 space-y-6">
            <header className="space-y-3 border-b border-slate-100 dark:border-[#1e2a35] pb-5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                <span className="font-medium text-emerald-700 dark:text-emerald-400">
                  Track {track.number}
                </span>
                <span aria-hidden="true">·</span>
                <span>{lesson.difficulty}</span>
                <span aria-hidden="true">·</span>
                <span>{lesson.estimatedMinutes} min estimate</span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white [text-wrap:balance]">
                {lesson.title}
              </h1>
              <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                {lesson.summary}
              </p>
            </header>

            {/* Key Takeaways */}
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Key takeaways
              </h2>
              <ul className="anim-stagger space-y-2.5 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                {lesson.keyPoints.map((point, index) => (
                  <li key={index} className="flex items-start gap-3">
                    <span className="font-mono text-xs text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums shrink-0">
                      0{index + 1}.
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Code Example Block */}
            <section className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Example: <span className="font-mono font-normal text-slate-600 dark:text-slate-300">{lesson.codeTitle}</span>
                </h2>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border border-slate-200 dark:border-[#2a3b4a] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <pre className="rounded-xl bg-slate-950 text-slate-100 p-5 overflow-x-auto text-xs sm:text-sm font-mono leading-relaxed border border-slate-800">
                <code>{lesson.codeSnippet}</code>
              </pre>
            </section>

            {/* Free Resources */}
            <section className="space-y-2.5">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Free reading resources
              </h2>
              <ul className="divide-y divide-slate-100 dark:divide-[#1e2a35] border-y border-slate-100 dark:border-[#1e2a35]">
                {lesson.resources.map((res) => (
                  <li key={res.url}>
                    <a
                      href={res.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-3 flex items-center justify-between gap-4 text-sm text-slate-800 dark:text-slate-200 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors"
                    >
                      <span className="font-medium">{res.label}</span>
                      <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 shrink-0">
                        <span>{res.source}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>

            {/* Quick Knowledge Check */}
            <section className="space-y-4 pt-2">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Quick knowledge check
                </h2>
                {record?.quizPassed && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Passed</span>
                  </span>
                )}
              </div>

              <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                {lesson.quiz.prompt}
              </p>

              <fieldset className="space-y-2">
                <legend className="sr-only">Choose the best answer</legend>
                {lesson.quiz.options.map((opt, idx) => {
                  const isPicked = selectedOption === idx;
                  const showCorrect = quizSubmitted && idx === lesson.quiz.correctIndex;
                  const showWrong = quizSubmitted && isPicked && idx !== lesson.quiz.correctIndex;

                  return (
                    <label
                      key={idx}
                      className={`flex items-start gap-3 p-3.5 rounded-xl border text-sm cursor-pointer transition-colors ${
                        showCorrect
                          ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/30 text-slate-900 dark:text-white'
                          : showWrong
                            ? 'border-red-500 bg-red-50/70 dark:bg-red-950/30 text-slate-900 dark:text-white'
                            : isPicked
                              ? 'border-slate-900 dark:border-slate-300 bg-slate-50 dark:bg-[#1a2632] text-slate-900 dark:text-white'
                              : 'border-slate-200 dark:border-[#22303c] hover:border-slate-300 dark:hover:border-[#324656] text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`quiz-${lesson.id}`}
                        checked={isPicked}
                        onChange={() => {
                          setSelectedOption(idx);
                          setQuizSubmitted(false);
                        }}
                        className="mt-1 accent-emerald-600"
                      />
                      <span>{opt}</span>
                    </label>
                  );
                })}
              </fieldset>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={selectedOption === null}
                  onClick={handleCheckQuiz}
                  className="btn-press px-4 py-2 text-sm font-medium rounded-lg bg-slate-900 dark:bg-emerald-600 text-white hover:bg-slate-800 dark:hover:bg-emerald-700 disabled:opacity-50"
                >
                  Check answer
                </button>
                {quizSubmitted && (
                  <p
                    key={isQuizCorrect ? 'quiz-ok' : 'quiz-err'}
                    className={`text-xs leading-relaxed ${
                      isQuizCorrect
                        ? 'anim-pop-in text-emerald-700 dark:text-emerald-400'
                        : 'anim-shake text-red-700 dark:text-red-300'
                    }`}
                  >
                    <strong>{isQuizCorrect ? 'Correct! ' : 'Not quite. '}</strong>
                    {lesson.quiz.explanation}
                  </p>
                )}
              </div>
            </section>
          </div>

          {/* Prev / Next lesson navigation */}
          <nav className="flex items-center justify-between gap-4" aria-label="Lesson navigation">
            {prevLesson ? (
              <button
                type="button"
                onClick={() => onSelectLesson(prevLesson)}
                className="text-left px-4 py-3 rounded-xl border border-slate-200 dark:border-[#22303c] bg-white dark:bg-[#131c24] hover:border-slate-300 dark:hover:border-[#324656] transition-colors max-w-[48%]"
              >
                <span className="block text-xs text-slate-500 dark:text-slate-400">Previous</span>
                <span className="block text-sm font-medium text-slate-900 dark:text-white truncate">
                  {prevLesson.title}
                </span>
              </button>
            ) : (
              <div />
            )}

            {nextLesson && (
              <button
                type="button"
                onClick={() => onSelectLesson(nextLesson)}
                className="text-right px-4 py-3 rounded-xl border border-slate-200 dark:border-[#22303c] bg-white dark:bg-[#131c24] hover:border-emerald-600 dark:hover:border-emerald-500 transition-colors max-w-[48%]"
              >
                <span className="block text-xs text-slate-500 dark:text-slate-400">Next lesson</span>
                <span className="block text-sm font-medium text-slate-900 dark:text-white truncate">
                  {nextLesson.title}
                </span>
              </button>
            )}
          </nav>
        </article>

        {/* Right Zone: Status, Focus Timer & Personal Notes */}
        <aside className="anim-fade-up anim-delay-1 lg:col-span-4 space-y-5 lg:sticky lg:top-20">
          {/* Status Control */}
          <div className="card-lift bg-white/95 dark:bg-[#131c24]/95 border border-slate-200 dark:border-[#22303c] rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Lesson status</h2>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0b1117]">
              {(
                [
                  { id: 'not_started', label: 'Up next' },
                  { id: 'in_progress', label: 'Studying' },
                  { id: 'completed', label: 'Done' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleStatusChange(item.id)}
                  className={`py-2 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    status === item.id
                      ? item.id === 'completed'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-white dark:bg-[#1f2d3a] text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Focus Timer */}
          <div className="bg-white dark:bg-[#131c24] border border-slate-200 dark:border-[#22303c] rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Focus timer</h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {running ? 'Running' : elapsedSeconds > 0 ? 'Paused' : 'Ready'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0b1117]">
              {TIMER_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setRunning(false);
                    setElapsedSeconds(0);
                    setMode(preset.id);
                    setSessionFeedback(null);
                  }}
                  className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    mode === preset.id
                      ? 'bg-white dark:bg-[#1f2d3a] text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col items-center justify-center py-2">
              <div className="relative w-36 h-36 flex items-center justify-center">
                <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
                  <circle
                    cx="60"
                    cy="60"
                    r="52"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="6"
                    className="text-slate-100 dark:text-[#1e2a35]"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r="52"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={326.73}
                    strokeDashoffset={
                      activePreset.seconds > 0
                        ? 326.73 * (1 - Math.min(1, elapsedSeconds / activePreset.seconds))
                        : 326.73 * (1 - ((elapsedSeconds % 60) / 60))
                    }
                    className={`text-emerald-600 dark:text-emerald-500 transition-[stroke-dashoffset] duration-700 ease-linear ${
                      running ? 'drop-shadow-[0_0_6px_rgba(16,185,129,0.55)]' : ''
                    }`}
                  />
                </svg>
                <div className="text-center">
                  <p className="font-mono text-2xl font-semibold tracking-tight tabular-nums text-slate-900 dark:text-white">
                    {formatClock(displaySeconds)}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    {Math.floor(elapsedSeconds / 60)}m {elapsedSeconds % 60}s
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSessionFeedback(null);
                  setRunning((prev) => !prev);
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors"
              >
                {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{running ? 'Pause' : elapsedSeconds > 0 ? 'Resume' : 'Start'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setElapsedSeconds(0);
                }}
                aria-label="Reset timer"
                className="inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-300 dark:border-[#2a3b4a] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#1b2733] transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>

            {elapsedSeconds >= 30 && (
              <button
                type="button"
                disabled={savingSession}
                onClick={handleSaveTimerSession}
                className="w-full py-2 px-4 rounded-lg border border-emerald-600 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 text-xs font-semibold transition-colors disabled:opacity-60"
              >
                {savingSession
                  ? 'Saving session...'
                  : `Log ${Math.max(1, Math.round(elapsedSeconds / 60))} min to progress`}
              </button>
            )}

            {sessionFeedback && (
              <p className="text-xs text-emerald-700 dark:text-emerald-400">{sessionFeedback}</p>
            )}
          </div>

          {/* Personal Notes */}
          <div className="bg-white dark:bg-[#131c24] border border-slate-200 dark:border-[#22303c] rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="lesson-notes"
                className="text-sm font-semibold text-slate-900 dark:text-white"
              >
                Personal notes
              </label>
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {notesDraft.length}/{SCHEMA_LIMITS.NOTES_MAX}
              </span>
            </div>
            <textarea
              id="lesson-notes"
              rows={6}
              maxLength={SCHEMA_LIMITS.NOTES_MAX}
              value={notesDraft}
              onChange={(e) => {
                setNotesDraft(e.target.value);
                setNotesFeedback(null);
              }}
              placeholder="Jot down concepts in your own words, tricky edge cases, or ideas to practice..."
              className="w-full rounded-xl border border-slate-300 dark:border-[#2a3b4a] bg-slate-50 dark:bg-[#0b1117] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600 resize-y"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                disabled={transcribingNote}
                onClick={() => void handleToggleDictation()}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap disabled:opacity-60 ${
                  dictating
                    ? 'border-red-500 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300'
                    : 'border-slate-300 dark:border-[#2a3b4a] text-slate-700 dark:text-slate-200 hover:border-emerald-600'
                }`}
              >
                {transcribingNote ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />
                ) : dictating ? (
                  <Square className="w-3.5 h-3.5" />
                ) : (
                  <Mic className="w-3.5 h-3.5 text-emerald-600" />
                )}
                <span>
                  {transcribingNote ? 'Transcribing...' : dictating ? 'Stop' : 'Dictate'}
                </span>
                {dictating && (
                  <span className="inline-flex items-end gap-0.5 h-3 ml-0.5" aria-hidden="true">
                    <span className="w-0.5 h-full bg-red-500 rounded-full anim-eq-bar" />
                    <span className="w-0.5 h-full bg-red-500 rounded-full anim-eq-bar" style={{ animationDelay: '0.15s' }} />
                    <span className="w-0.5 h-full bg-red-500 rounded-full anim-eq-bar" style={{ animationDelay: '0.3s' }} />
                  </span>
                )}
              </button>
              <button
                type="button"
                disabled={savingNotes}
                onClick={handleSaveNotes}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold hover:opacity-90 transition-opacity disabled:opacity-60 whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingNotes ? 'Saving...' : 'Save notes'}</span>
              </button>
            </div>
            {notesFeedback && (
              <p className="text-xs text-emerald-700 dark:text-emerald-400">{notesFeedback}</p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
