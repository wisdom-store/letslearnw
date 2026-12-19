import { useState } from 'react';
import { Check, ExternalLink } from 'lucide-react';
import { getTrackById, PROJECTS } from '../data/curriculum';
import { ProjectDefinition, ProjectProgressRecord, ProjectStatus, SCHEMA_LIMITS } from '../types';

interface ProjectsViewProps {
  projectProgress: Record<string, ProjectProgressRecord>;
  onSaveProject: (
    project: ProjectDefinition,
    updates: Partial<{ status: ProjectStatus; completedSteps: string[]; repoUrl: string }>,
  ) => Promise<void>;
}

const STATUS_OPTIONS: { id: ProjectStatus; label: string }[] = [
  { id: 'planned', label: 'Planned' },
  { id: 'building', label: 'Building' },
  { id: 'shipped', label: 'Shipped' },
];

export function ProjectsView({ projectProgress, onSaveProject }: ProjectsViewProps) {
  const [repoDrafts, setRepoDrafts] = useState<Record<string, string>>({});
  const [savingRepoId, setSavingRepoId] = useState<string | null>(null);
  const [repoError, setRepoError] = useState<Record<string, string>>({});

  const shippedCount = PROJECTS.filter((p) => projectProgress[p.id]?.status === 'shipped').length;

  const handleToggleStep = async (project: ProjectDefinition, stepId: string) => {
    const existing = projectProgress[project.id];
    const currentSteps = existing?.completedSteps ?? [];
    const nextSteps = currentSteps.includes(stepId)
      ? currentSteps.filter((id) => id !== stepId)
      : [...currentSteps, stepId];

    let nextStatus: ProjectStatus = existing?.status ?? 'planned';
    if (nextSteps.length === project.steps.length) {
      nextStatus = 'shipped';
    } else if (nextSteps.length > 0 && nextStatus === 'planned') {
      nextStatus = 'building';
    }

    await onSaveProject(project, {
      completedSteps: nextSteps,
      status: nextStatus,
    });
  };

  const handleSaveRepo = async (project: ProjectDefinition) => {
    const raw = (repoDrafts[project.id] ?? projectProgress[project.id]?.repoUrl ?? '').trim();
    if (raw && !/^https?:\/\//i.test(raw)) {
      setRepoError((prev) => ({
        ...prev,
        [project.id]: 'Please enter a full URL starting with https://',
      }));
      return;
    }

    setRepoError((prev) => ({ ...prev, [project.id]: '' }));
    setSavingRepoId(project.id);
    try {
      await onSaveProject(project, { repoUrl: raw.slice(0, SCHEMA_LIMITS.REPO_URL_MAX) });
    } finally {
      setSavingRepoId(null);
    }
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Hands-on projects
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
            Turn every track into something real you can push to GitHub. Check off each milestone as you build.
          </p>
        </div>
        <p className="text-sm text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
          <strong className="text-slate-900 dark:text-white">{shippedCount}</strong> of {PROJECTS.length} shipped
        </p>
      </header>

      <div className="anim-stagger grid grid-cols-1 lg:grid-cols-2 gap-6">
        {PROJECTS.map((project) => {
          const track = getTrackById(project.trackId);
          const record = projectProgress[project.id];
          const status: ProjectStatus = record?.status ?? 'planned';
          const completedSteps = record?.completedSteps ?? [];
          const pct = Math.round((completedSteps.length / project.steps.length) * 100);
          const repoValue = repoDrafts[project.id] ?? record?.repoUrl ?? '';

          return (
            <article
              key={project.id}
              className="card-lift bg-white/95 dark:bg-[#131c24]/95 border border-slate-200 dark:border-[#22303c] rounded-2xl p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      <span className="font-medium text-emerald-700 dark:text-emerald-400">
                        Track {track.number}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{project.difficulty}</span>
                      <span aria-hidden="true">·</span>
                      <span>~{project.estimatedHours} hrs</span>
                    </div>
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      {project.title}
                    </h2>
                  </div>

                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums shrink-0 mt-1">
                    {pct}%
                  </span>
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {project.summary}
                </p>

                <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-[#0b1117] overflow-hidden">
                  <div
                    className="progress-shine h-full rounded-full bg-emerald-600 transition-[width] duration-500 ease-out"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                {/* Status segmented selector */}
                <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0b1117]">
                  {STATUS_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onSaveProject(project, { status: opt.id })}
                      className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        status === opt.id
                          ? opt.id === 'shipped'
                            ? 'bg-emerald-600 text-white shadow-sm'
                            : 'bg-white dark:bg-[#1f2d3a] text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {/* Milestone checklist */}
                <ul className="space-y-2 pt-1">
                  {project.steps.map((step) => {
                    const checked = completedSteps.includes(step.id);
                    return (
                      <li key={step.id}>
                        <button
                          type="button"
                          onClick={() => handleToggleStep(project, step.id)}
                          className="w-full text-left flex items-start gap-3 py-1.5 group"
                        >
                          <span
                            className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-all duration-200 ${
                              checked
                                ? 'anim-celebrate bg-emerald-600 border-emerald-600 text-white'
                                : 'border-slate-300 dark:border-[#324656] group-hover:border-emerald-600'
                            }`}
                          >
                            {checked && <Check className="w-3 h-3" strokeWidth={3} />}
                          </span>
                          <span
                            className={`text-sm leading-snug ${
                              checked
                                ? 'line-through text-slate-400 dark:text-slate-500'
                                : 'text-slate-700 dark:text-slate-200'
                            }`}
                          >
                            {step.label}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* Repo link input */}
              <div className="pt-4 border-t border-slate-100 dark:border-[#1e2a35] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={`repo-${project.id}`}
                    className="text-xs font-medium text-slate-600 dark:text-slate-300"
                  >
                    GitHub or live link
                  </label>
                  {record?.repoUrl && (
                    <a
                      href={record.repoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline"
                    >
                      <span>Open</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    id={`repo-${project.id}`}
                    type="url"
                    maxLength={SCHEMA_LIMITS.REPO_URL_MAX}
                    value={repoValue}
                    onChange={(e) => {
                      setRepoDrafts((prev) => ({ ...prev, [project.id]: e.target.value }));
                      if (repoError[project.id]) {
                        setRepoError((prev) => ({ ...prev, [project.id]: '' }));
                      }
                    }}
                    placeholder="https://github.com/username/project"
                    className="flex-1 min-w-0 px-3 py-2 text-xs rounded-lg border border-slate-300 dark:border-[#2a3b4a] bg-slate-50 dark:bg-[#0b1117] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                  <button
                    type="button"
                    disabled={savingRepoId === project.id}
                    onClick={() => handleSaveRepo(project)}
                    className="px-3.5 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 disabled:opacity-60"
                  >
                    {savingRepoId === project.id ? 'Saving...' : 'Save'}
                  </button>
                </div>
                {repoError[project.id] && (
                  <p className="text-xs text-red-600 dark:text-red-400">{repoError[project.id]}</p>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
