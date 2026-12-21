import type { ReactNode } from "react";

export function Card({
  children,
  className = "",
  ariaLabel,
}: {
  children: ReactNode;
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <section
      aria-label={ariaLabel}
      className={`rounded-xl border border-line bg-surface shadow-card ${className}`}
    >
      {children}
    </section>
  );
}

export function CardHeader({
  icon,
  title,
  meta,
  id,
}: {
  icon?: ReactNode;
  title: ReactNode;
  meta?: ReactNode;
  id?: string;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-line px-4 py-3.5 sm:px-6">
      <h2 id={id} className="flex items-center gap-2 text-base font-semibold text-ink">
        {icon ? (
          <span className="text-ink-muted" aria-hidden="true">
            {icon}
          </span>
        ) : null}
        {title}
      </h2>
      {meta ? <div className="text-sm text-ink-muted">{meta}</div> : null}
    </div>
  );
}
