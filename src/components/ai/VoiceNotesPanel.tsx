import { ChangeEvent, useEffect, useRef, useState } from 'react';
import { Check, Copy, Loader2, Mic, NotebookPen, Square, Upload } from 'lucide-react';
import { fileToBase64, transcribeAudio } from '../../lib/aiApi';

interface VoiceNotesPanelProps {
  activeLessonTitle: string;
  onAppendToLessonNotes: (text: string) => Promise<void>;
}

const ACCEPTED_AUDIO = '.mp3,.wav,.webm,.ogg,.m4a,.aac,.flac,audio/*';
const MAX_UPLOAD_BYTES = 12 * 1024 * 1024;

export function VoiceNotesPanel({
  activeLessonTitle,
  onAppendToLessonNotes,
}: VoiceNotesPanelProps) {
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [transcribing, setTranscribing] = useState(false);
  const [sourceLabel, setSourceLabel] = useState<string | null>(null);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [appending, setAppending] = useState(false);
  const [appendSuccess, setAppendSuccess] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  useEffect(() => {
    if (!recording) return;
    const id = window.setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [recording]);

  useEffect(() => {
    return () => {
      recorderRef.current?.stop();
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const runTranscription = async (blob: Blob, label: string, mimeHint?: string) => {
    setError(null);
    setAppendSuccess(null);
    if (blob.size === 0) {
      setError('The audio recording is empty. Please try again.');
      return;
    }
    if (blob.size > MAX_UPLOAD_BYTES) {
      setError('Audio file must be 12 MB or smaller.');
      return;
    }

    setTranscribing(true);
    setSourceLabel(label);
    try {
      const audioBase64 = await fileToBase64(blob);
      const mimeType = (mimeHint || blob.type || 'audio/webm').split(';')[0];
      const result = await transcribeAudio({ audioBase64, mimeType });
      setTranscript(result.transcript);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to transcribe audio.');
    } finally {
      setTranscribing(false);
    }
  };

  const handleStartRecording = async () => {
    setError(null);
    setAppendSuccess(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setError('Microphone recording is not supported in this browser. Upload an audio file instead.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const mime = recorder.mimeType || 'audio/webm';
        const audioBlob = new Blob(chunksRef.current, { type: mime });
        setRecording(false);
        void runTranscription(audioBlob, 'Microphone recording', mime);
      };

      setRecordSeconds(0);
      setRecording(true);
      recorder.start();
    } catch {
      setError('Microphone access was denied. Check browser permissions or upload an audio file.');
    }
  };

  const handleStopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    void runTranscription(file, file.name, file.type);
  };

  const handleCopy = async () => {
    if (!transcript) return;
    try {
      await navigator.clipboard.writeText(transcript);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleAppendNotes = async () => {
    if (!transcript.trim()) return;
    setAppending(true);
    setAppendSuccess(null);
    setError(null);
    try {
      await onAppendToLessonNotes(transcript.trim());
      setAppendSuccess(`Added to notes for "${activeLessonTitle}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save to lesson notes.');
    } finally {
      setAppending(false);
    }
  };

  const mins = Math.floor(recordSeconds / 60);
  const secs = recordSeconds % 60;

  return (
    <div className="bg-white/95 dark:bg-[#131c24]/95 border border-slate-200 dark:border-[#22303c] rounded-2xl p-6 space-y-6">
      <div className="space-y-1">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          Transcribe voice notes &amp; lectures
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Record straight from your microphone or upload an audio clip (MP3, WAV, WebM, M4A, OGG, AAC, or FLAC up to 12 MB).
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Microphone Recorder */}
        <div className="rounded-xl border border-slate-200 dark:border-[#22303c] bg-slate-50/70 dark:bg-[#0b1117]/70 p-5 flex flex-col justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Record a voice note
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
              {recording ? (
                <>
                  <span className="inline-flex items-end gap-0.5 h-3.5" aria-hidden="true">
                    <span className="w-1 h-full bg-red-500 rounded-full anim-eq-bar" />
                    <span className="w-1 h-full bg-red-500 rounded-full anim-eq-bar" style={{ animationDelay: '0.15s' }} />
                    <span className="w-1 h-full bg-red-500 rounded-full anim-eq-bar" style={{ animationDelay: '0.3s' }} />
                    <span className="w-1 h-full bg-red-500 rounded-full anim-eq-bar" style={{ animationDelay: '0.45s' }} />
                  </span>
                  <span>
                    Recording... {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
                  </span>
                </>
              ) : (
                'Summarize what you learned in your own words.'
              )}
            </p>
          </div>
          <button
            type="button"
            disabled={transcribing}
            onClick={recording ? handleStopRecording : () => void handleStartRecording()}
            className={`btn-press inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold disabled:opacity-50 ${
              recording
                ? 'bg-red-600 hover:bg-red-700 text-white'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
            }`}
          >
            {recording ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            <span>{recording ? 'Stop & transcribe' : 'Start recording'}</span>
          </button>
        </div>

        {/* File Upload */}
        <div className="rounded-xl border border-slate-200 dark:border-[#22303c] bg-slate-50/70 dark:bg-[#0b1117]/70 p-5 flex flex-col justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Upload audio file
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Transcribe saved tutorials, podcasts, or study recordings.
            </p>
          </div>
          <label
            className={`inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-slate-300 dark:border-[#2a3b4a] bg-white dark:bg-[#131c24] text-sm font-semibold text-slate-800 dark:text-slate-100 hover:border-emerald-600 transition-colors cursor-pointer ${
              transcribing || recording ? 'opacity-50 pointer-events-none' : ''
            }`}
          >
            <Upload className="w-4 h-4 text-emerald-600" />
            <span>Choose audio file</span>
            <input
              type="file"
              accept={ACCEPTED_AUDIO}
              onChange={handleFileChange}
              disabled={transcribing || recording}
              className="sr-only"
            />
          </label>
        </div>
      </div>

      {transcribing && (
        <div className="inline-flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
          <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
          <span>Transcribing {sourceLabel ?? 'audio'}...</span>
        </div>
      )}

      {error && (
        <div
          key={error}
          className="anim-shake px-3.5 py-2.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 text-xs text-red-700 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {transcript && (
        <div className="anim-pop-in space-y-3 pt-2 border-t border-slate-100 dark:border-[#1e2a35]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Transcript{sourceLabel ? ` · ${sourceLabel}` : ''}
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-[#2a3b4a] text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-emerald-600 transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
              <button
                type="button"
                disabled={appending}
                onClick={() => void handleAppendNotes()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-emerald-600 text-white text-xs font-semibold hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                <NotebookPen className="w-3.5 h-3.5" />
                <span>{appending ? 'Saving...' : 'Save to lesson notes'}</span>
              </button>
            </div>
          </div>

          <textarea
            rows={7}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            aria-label="Audio transcript"
            className="w-full rounded-xl border border-slate-300 dark:border-[#2a3b4a] bg-slate-50 dark:bg-[#0b1117] px-4 py-3 text-sm text-slate-900 dark:text-slate-100 leading-relaxed focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />

          {appendSuccess && (
            <p className="text-xs text-emerald-700 dark:text-emerald-400">{appendSuccess}</p>
          )}
        </div>
      )}
    </div>
  );
}
