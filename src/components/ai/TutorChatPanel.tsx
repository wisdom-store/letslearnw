import { FormEvent, useEffect, useRef, useState } from 'react';
import { ExternalLink, Globe, Send, Trash2 } from 'lucide-react';
import {
  ChatMessageItem,
  ChatModelId,
  isSafeWebUrl,
  sendTutorChat,
  TutorRoleId,
} from '../../lib/aiApi';
import { SafeMarkdown } from './SafeMarkdown';

const MODEL_OPTIONS: Array<{ id: ChatModelId; label: string; hint: string }> = [
  { id: 'gemini-helium', label: 'Balanced + Search', hint: 'gemini-helium' },
  { id: 'gemini-3.5-flash-lite', label: 'Fast Answers', hint: 'gemini-3.5-flash-lite' },
];

const ROLE_OPTIONS: Array<{ id: TutorRoleId; label: string }> = [
  { id: 'mentor', label: 'Mentor' },
  { id: 'reviewer', label: 'Code Reviewer' },
  { id: 'interviewer', label: 'Interview Coach' },
  { id: 'debugger', label: 'Debugger' },
];

const STARTER_PROMPTS = [
  'Explain CSS Flexbox vs Grid with a quick layout example',
  'What are the latest React 19 features I should learn?',
  'Quiz me on JavaScript closures with one interview question',
  'Why does my fetch call hit a CORS error locally?',
];

export function TutorChatPanel() {
  const [model, setModel] = useState<ChatModelId>('gemini-helium');
  const [role, setRole] = useState<TutorRoleId>('mentor');
  const [useSearch, setUseSearch] = useState(false);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, loading]);

  const searchEnabled = model === 'gemini-helium' && useSearch;

  const submitMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || loading) return;

    setError(null);
    const userMsg: ChatMessageItem = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setDraft('');
    setLoading(true);

    try {
      const result = await sendTutorChat({
        model,
        role,
        messages: nextHistory.map((m) => ({ role: m.role, content: m.content })),
        useSearch: searchEnabled,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: result.text || 'I could not generate a reply for that prompt. Please try again.',
          model: result.model,
          sources: result.sources,
          searchUsed: result.searchUsed,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach the tutor right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitMessage(draft);
  };

  return (
    <div className="bg-white/95 dark:bg-[#131c24]/95 border border-slate-200 dark:border-[#22303c] rounded-2xl overflow-hidden flex flex-col">
      {/* Controls bar */}
      <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-[#1e2a35] flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor="tutor-role" className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Role
            </label>
            <select
              id="tutor-role"
              value={role}
              onChange={(e) => setRole(e.target.value as TutorRoleId)}
              className="rounded-lg border border-slate-300 dark:border-[#2a3b4a] bg-slate-50 dark:bg-[#0b1117] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              {ROLE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="tutor-model" className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Mode
            </label>
            <select
              id="tutor-model"
              value={model}
              onChange={(e) => setModel(e.target.value as ChatModelId)}
              className="rounded-lg border border-slate-300 dark:border-[#2a3b4a] bg-slate-50 dark:bg-[#0b1117] px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              {MODEL_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <label
            className={`inline-flex items-center gap-2 text-xs select-none ${
              model === 'gemini-helium'
                ? 'text-slate-700 dark:text-slate-200 cursor-pointer'
                : 'text-slate-400 dark:text-slate-500 cursor-not-allowed'
            }`}
            title={
              model === 'gemini-helium'
                ? 'Ground answers with live Google Search results'
                : 'Switch mode to Balanced + Search to enable live web search'
            }
          >
            <input
              type="checkbox"
              checked={searchEnabled}
              disabled={model !== 'gemini-helium'}
              onChange={(e) => setUseSearch(e.target.checked)}
              className="accent-emerald-600 rounded"
            />
            <Globe className="w-3.5 h-3.5" />
            <span>Live web search</span>
          </label>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setMessages([]);
              setError(null);
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-[#2a3b4a] text-slate-600 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear chat</span>
          </button>
        )}
      </div>

      {/* Scrollable conversation thread */}
      <div className="h-[420px] sm:h-[460px] overflow-y-auto p-5 space-y-5">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col justify-center items-center text-center space-y-5 px-4">
            <div className="space-y-1.5 max-w-md">
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                Ask your coding tutor anything
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Get step-by-step explanations, review code snippets, practice interviews, or search live web docs.
              </p>
            </div>
            <div className="anim-stagger grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full max-w-xl">
              {STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void submitMessage(prompt)}
                  className="btn-press text-left p-3.5 rounded-xl border border-slate-200 dark:border-[#22303c] bg-slate-50/70 dark:bg-[#0b1117]/70 hover:border-emerald-600 dark:hover:border-emerald-500 text-xs text-slate-700 dark:text-slate-200 leading-relaxed"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`anim-pop-in flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 ${
                  msg.role === 'user'
                    ? 'bg-emerald-600 text-white text-sm leading-relaxed whitespace-pre-wrap'
                    : 'bg-slate-50 dark:bg-[#0b1117] border border-slate-200 dark:border-[#22303c]'
                }`}
              >
                {msg.role === 'user' ? (
                  msg.content
                ) : (
                  <div className="space-y-3">
                    <SafeMarkdown content={msg.content} />
                    {msg.sources && msg.sources.length > 0 && (
                      <div className="pt-2.5 border-t border-slate-200 dark:border-[#22303c] space-y-1.5">
                        <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          Web sources
                        </p>
                        <ul className="space-y-1">
                          {msg.sources.filter((s) => isSafeWebUrl(s.url)).map((source) => (
                            <li key={source.url}>
                              <a
                                href={source.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400 hover:underline break-all"
                              >
                                <ExternalLink className="w-3 h-3 shrink-0" />
                                <span>{source.title || source.url}</span>
                              </a>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {msg.model && (
                      <p className="font-mono text-[10px] text-slate-400 dark:text-slate-500">
                        {msg.model}
                        {msg.searchUsed ? ' · search grounded' : ''}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))
        )}

        {loading && (
          <div className="anim-pop-in flex justify-start">
            <div className="inline-flex items-center gap-2.5 rounded-2xl px-4 py-3 bg-slate-50 dark:bg-[#0b1117] border border-slate-200 dark:border-[#22303c] text-xs text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1" aria-hidden="true">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 anim-dot" />
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 anim-dot" style={{ animationDelay: '0.16s' }} />
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 anim-dot" style={{ animationDelay: '0.32s' }} />
              </span>
              <span>Thinking{searchEnabled ? ' and checking web sources' : ''}...</span>
            </div>
          </div>
        )}

        <div ref={scrollEndRef} />
      </div>

      {error && (
        <div
          key={error}
          className="anim-shake mx-5 mb-3 px-3.5 py-2.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 text-xs text-red-700 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="p-4 border-t border-slate-100 dark:border-[#1e2a35] flex items-end gap-2.5"
      >
        <textarea
          rows={2}
          maxLength={6000}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              void submitMessage(draft);
            }
          }}
          placeholder="Ask about HTML, CSS, JavaScript, React, APIs, or paste code to review..."
          className="flex-1 rounded-xl border border-slate-300 dark:border-[#2a3b4a] bg-slate-50 dark:bg-[#0b1117] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600 resize-none"
        />
        <button
          type="submit"
          disabled={loading || !draft.trim()}
          className="btn-press inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold disabled:opacity-50 shrink-0 shadow-sm hover:shadow-md"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </div>
  );
}
