export function DevEmblem({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const sizeClass =
    size === 'sm'
      ? 'w-8 h-8 text-[11px]'
      : size === 'lg'
        ? 'w-16 h-16 text-base'
        : 'w-11 h-11 text-xs';

  return (
    <span
      className={`${sizeClass} inline-flex items-center justify-center rounded-full bg-slate-950 dark:bg-black border border-slate-800 font-mono font-medium tracking-tight shrink-0 select-none`}
      aria-hidden="true"
    >
      <span className="text-white">&lt;.</span>
      <span className="text-emerald-400">dev</span>
      <span className="text-white">/&gt;</span>
    </span>
  );
}
