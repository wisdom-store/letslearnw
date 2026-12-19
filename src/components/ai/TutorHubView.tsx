import { useState } from 'react';
import { MapPin, MessageSquare, Mic } from 'lucide-react';
import { StudySpotsPanel } from './StudySpotsPanel';
import { TutorChatPanel } from './TutorChatPanel';
import { VoiceNotesPanel } from './VoiceNotesPanel';

type TutorSubTab = 'chat' | 'spots' | 'voice';

interface TutorHubViewProps {
  activeLessonTitle: string;
  onAppendToLessonNotes: (text: string) => Promise<void>;
}

const SUB_TABS: Array<{ id: TutorSubTab; label: string; icon: typeof MessageSquare }> = [
  { id: 'chat', label: 'Tutor Chat', icon: MessageSquare },
  { id: 'spots', label: 'Study Spots', icon: MapPin },
  { id: 'voice', label: 'Voice Notes', icon: Mic },
];

export function TutorHubView({ activeLessonTitle, onAppendToLessonNotes }: TutorHubViewProps) {
  const [tab, setTab] = useState<TutorSubTab>('chat');

  return (
    <div className="space-y-6">
      <header className="anim-fade-up flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Study Tutor
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Chat with live web search, find study spots on Google Maps, or transcribe voice notes into your lessons.
          </p>
        </div>
      </header>

      <div
        role="tablist"
        aria-label="Tutor tools"
        className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-[#22303c] pb-3"
      >
        {SUB_TABS.map(({ id, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(id)}
              className={`btn-press inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap ${
                active
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-white/90 dark:bg-[#131c24]/90 border border-slate-200 dark:border-[#22303c] text-slate-700 dark:text-slate-300 hover:border-emerald-600'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      <div key={tab} className="anim-slide-right">
        {tab === 'chat' && <TutorChatPanel />}
        {tab === 'spots' && <StudySpotsPanel />}
        {tab === 'voice' && (
          <VoiceNotesPanel
            activeLessonTitle={activeLessonTitle}
            onAppendToLessonNotes={onAppendToLessonNotes}
          />
        )}
      </div>
    </div>
  );
}
