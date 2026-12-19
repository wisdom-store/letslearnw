import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, X } from 'lucide-react';
import { CameraPreset } from './DevSceneCanvas';

interface SceneControlDockProps {
  explode: number;
  spinSpeed: number;
  cameraPreset: CameraPreset;
  onChangeExplode: (value: number) => void;
  onChangeSpinSpeed: (value: number) => void;
  onSelectPreset: (preset: CameraPreset) => void;
  onExit: () => void;
}

const PRESETS: { id: CameraPreset; label: string }[] = [
  { id: 'hero', label: 'Hero' },
  { id: 'front', label: 'Front' },
  { id: 'top', label: 'Top' },
  { id: 'side', label: 'Side' },
];

export function SceneControlDock({
  explode,
  spinSpeed,
  cameraPreset,
  onChangeExplode,
  onChangeSpinSpeed,
  onSelectPreset,
  onExit,
}: SceneControlDockProps) {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'h' || e.key === 'H') {
        setCollapsed((prev) => !prev);
      } else if (e.key === 'Escape') {
        onExit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onExit]);

  return (
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 max-w-[min(920px,94vw)] flex flex-col items-center gap-2 pointer-events-none">
      {/* Top toggle edge */}
      <div className="flex items-center gap-2 pointer-events-auto">
        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-[#2a3b4a] bg-white/95 dark:bg-[#131c24]/95 text-slate-800 dark:text-slate-100 shadow-md hover:border-emerald-600 transition-colors whitespace-nowrap"
        >
          {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span>{collapsed ? 'Show Controls' : 'Hide Controls'}</span>
        </button>
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-[#2a3b4a] bg-white/95 dark:bg-[#131c24]/95 text-slate-800 dark:text-slate-100 shadow-md hover:border-red-500 hover:text-red-600 dark:hover:text-red-400 transition-colors whitespace-nowrap"
        >
          <X className="w-3.5 h-3.5" />
          <span>Back to app</span>
        </button>
      </div>

      {/* Collapsible bottom dock (solid rgba surface, no backdrop-filter over WebGL) */}
      <div
        className={`w-full pointer-events-auto rounded-2xl border border-slate-300 dark:border-[#2a3b4a] bg-white/95 dark:bg-[#131c24]/95 shadow-xl px-4 py-3 flex flex-wrap items-center justify-center gap-5 transition-transform duration-200 ${
          collapsed ? 'translate-y-[140%] opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'
        }`}
      >
        <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-200 whitespace-nowrap">
          <span>Explode</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={explode}
            onChange={(e) => onChangeExplode(Number(e.target.value))}
            className="w-24 accent-emerald-600"
          />
          <span className="font-mono w-9 text-right tabular-nums text-slate-500 dark:text-slate-400">
            {Math.round(explode * 100)}%
          </span>
        </label>

        <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-200 whitespace-nowrap">
          <span>Spin</span>
          <input
            type="range"
            min={0}
            max={2.5}
            step={0.1}
            value={spinSpeed}
            onChange={(e) => onChangeSpinSpeed(Number(e.target.value))}
            className="w-24 accent-emerald-600"
          />
          <span className="font-mono w-8 text-right tabular-nums text-slate-500 dark:text-slate-400">
            {spinSpeed.toFixed(1)}×
          </span>
        </label>

        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0b1117]">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelectPreset(p.id)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                cameraPreset === p.id
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
