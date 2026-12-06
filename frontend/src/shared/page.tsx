import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** The app's mark: a glowing red "record" dot on a navy tile. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'grid size-7 shrink-0 place-items-center rounded-lg border bg-gradient-to-b from-secondary to-card',
        className,
      )}
      aria-hidden="true"
    >
      <span className="size-[35%] rounded-full bg-red-500 shadow-[0_0_10px_var(--color-red-500)]" />
    </span>
  );
}

export function PageHeader({
  title,
  description,
  meta,
  actions,
}: {
  title: ReactNode;
  description?: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        {meta && <p className="mb-1.5 text-xs text-muted-foreground">{meta}</p>}
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1.5 max-w-xl text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  );
}

export function SectionTitle({ children, count }: { children: ReactNode; count?: ReactNode }) {
  return (
    <h2 className="mb-3 flex items-baseline gap-2 text-sm font-semibold">
      {children}
      {count !== undefined && <span className="text-xs font-normal text-muted-foreground">{count}</span>}
    </h2>
  );
}

export function EmptyState({ icon, children }: { icon?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-12 text-center text-sm text-muted-foreground">
      {icon && (
        <span className="grid size-10 place-items-center rounded-lg border bg-card [&_svg]:size-5">{icon}</span>
      )}
      {children}
    </div>
  );
}

export function ErrorMessage({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="my-3 text-sm text-destructive">
      {children}
    </p>
  );
}

/** Pulsing dot used while something runs in the background. */
export function PulseDot({ className }: { className?: string }) {
  return (
    <span
      className={cn('size-2 shrink-0 animate-pulse rounded-full bg-primary shadow-[0_0_10px_var(--color-primary)]', className)}
      aria-hidden="true"
    />
  );
}
