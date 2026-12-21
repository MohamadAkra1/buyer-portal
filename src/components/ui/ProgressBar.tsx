export function ProgressBar({
  value,
  label,
  hint,
}: {
  /** 0..100 */
  value: number;
  label: string;
  hint?: string;
}) {
  const clamped = Math.min(100, Math.max(0, value));
  return (
    <div
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className="space-y-1.5"
    >
      <div className="h-2 overflow-hidden rounded-full bg-slate-200">
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-500"
          style={{ width: `${clamped}%` }}
        />
      </div>
      {hint ? <p className="text-xs text-ink-muted tnum">{hint}</p> : null}
    </div>
  );
}
