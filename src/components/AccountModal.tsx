import React, { useState } from 'react';
import { LogOut, Moon, Sun, X } from 'lucide-react';
import { TRACKS } from '../data/curriculum';
import { SCHEMA_LIMITS, ThemeMode, TrackId, UserProfile } from '../types';

interface AccountModalProps {
  profile: UserProfile;
  theme: ThemeMode;
  onClose: () => void;
  onSave: (patch: {
    displayName: string;
    dailyGoalMinutes: number;
    targetFocus: TrackId;
    theme: ThemeMode;
  }) => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function AccountModal({ profile, theme, onClose, onSave, onSignOut }: AccountModalProps) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState(profile.dailyGoalMinutes);
  const [targetFocus, setTargetFocus] = useState<TrackId>(profile.targetFocus);
  const [selectedTheme, setSelectedTheme] = useState<ThemeMode>(theme);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        displayName: displayName.trim().slice(0, SCHEMA_LIMITS.DISPLAY_NAME_MAX) || profile.displayName,
        dailyGoalMinutes: Math.max(5, Math.min(480, Math.round(dailyGoalMinutes))),
        targetFocus,
        theme: selectedTheme,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="anim-fade-in fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
    >
      <div className="anim-scale-in w-full max-w-md bg-white dark:bg-[#131c24] border border-slate-200 dark:border-[#22303c] rounded-2xl p-6 shadow-xl space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="account-modal-title" className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Account &amp; study goals
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              {profile.email}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="pref-name" className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Display name
            </label>
            <input
              id="pref-name"
              type="text"
              maxLength={SCHEMA_LIMITS.DISPLAY_NAME_MAX}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-[#2a3b4a] bg-white dark:bg-[#0b1117] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              required
            />
          </div>

          <div>
            <label htmlFor="pref-goal" className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Daily study goal (minutes)
            </label>
            <input
              id="pref-goal"
              type="number"
              min={5}
              max={480}
              value={dailyGoalMinutes}
              onChange={(e) => setDailyGoalMinutes(Number(e.target.value))}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-[#2a3b4a] bg-white dark:bg-[#0b1117] text-slate-900 dark:text-slate-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
              required
            />
          </div>

          <div>
            <label htmlFor="pref-track" className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Current focus track
            </label>
            <select
              id="pref-track"
              value={targetFocus}
              onChange={(e) => setTargetFocus(e.target.value as TrackId)}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 dark:border-[#2a3b4a] bg-white dark:bg-[#0b1117] text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              {TRACKS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.number}. {t.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-200 mb-1.5">
              Appearance
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSelectedTheme('light')}
                className={`inline-flex items-center justify-center gap-2 py-2 px-3 text-xs font-medium rounded-lg border transition-colors ${
                  selectedTheme === 'light'
                    ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-[#2a3b4a] text-slate-600 dark:text-slate-300'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                <span>Light</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedTheme('dark')}
                className={`inline-flex items-center justify-center gap-2 py-2 px-3 text-xs font-medium rounded-lg border transition-colors ${
                  selectedTheme === 'dark'
                    ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-[#2a3b4a] text-slate-600 dark:text-slate-300'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                <span>Dark</span>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-[#2a3b4a] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#1a2530]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>

        <div className="pt-4 border-t border-slate-200 dark:border-[#22303c] flex items-center justify-between">
          <span className="text-xs text-slate-500 dark:text-slate-400">Signed in with Firebase</span>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400 hover:underline"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </div>
    </div>
  );
}
