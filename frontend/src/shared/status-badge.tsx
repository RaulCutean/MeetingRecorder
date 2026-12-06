import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { MeetingStatus, ProposalStatus, TaskStatus } from '../core/models.ts';
import { countDaysOverdue, plural } from '../core/dates.ts';

type BadgeTone = 'warning' | 'success' | 'danger' | 'neutral';

const STATUS_TONES: Record<MeetingStatus | ProposalStatus | TaskStatus, BadgeTone> = {
  PROCESSING: 'warning',
  READY: 'success',
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'danger',
  OPEN: 'neutral',
  DONE: 'neutral',
};

const TONE_CLASSES: Record<BadgeTone, string> = {
  warning: 'border-warning/25 bg-warning/10 text-warning',
  success: 'border-success/25 bg-success/10 text-success',
  danger: 'border-destructive/25 bg-destructive/10 text-destructive',
  neutral: 'border-border bg-muted text-muted-foreground',
};

function ToneBadge({ tone, children }: { tone: BadgeTone; children: ReactNode }) {
  return (
    <Badge variant="outline" className={cn('gap-1.5', TONE_CLASSES[tone])}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {children}
    </Badge>
  );
}

export function StatusBadge({ status }: { status: MeetingStatus | ProposalStatus | TaskStatus }) {
  return <ToneBadge tone={STATUS_TONES[status]}>{status.charAt(0) + status.slice(1).toLowerCase()}</ToneBadge>;
}

/** Shows "n days overdue" for an open task past its due date; nothing otherwise. */
export function OverdueBadge({ dueDate, isOpen }: { dueDate: string | null; isOpen: boolean }) {
  const daysOverdue = countDaysOverdue(dueDate);
  if (!isOpen || daysOverdue === 0) {
    return null;
  }
  return <ToneBadge tone="danger">{plural(daysOverdue, 'day')} overdue</ToneBadge>;
}
