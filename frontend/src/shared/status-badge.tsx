import type { MeetingStatus, ProposalStatus, TaskStatus } from '../core/models.ts';
import { countDaysOverdue, plural } from '../core/dates.ts';

type BadgeTone = 'gold' | 'emerald' | 'oxblood' | 'muted';

const STATUS_TONES: Record<MeetingStatus | ProposalStatus | TaskStatus, BadgeTone> = {
  PROCESSING: 'gold',
  READY: 'emerald',
  PENDING: 'gold',
  APPROVED: 'emerald',
  REJECTED: 'oxblood',
  OPEN: 'muted',
  DONE: 'muted',
};

export function StatusBadge({ status }: { status: MeetingStatus | ProposalStatus | TaskStatus }) {
  return <span className={`badge badge-${STATUS_TONES[status]}`}>{status.toLowerCase()}</span>;
}

/** Shows "n days overdue" for an open task past its due date; nothing otherwise. */
export function OverdueBadge({ dueDate, isOpen }: { dueDate: string | null; isOpen: boolean }) {
  const daysOverdue = countDaysOverdue(dueDate);
  if (!isOpen || daysOverdue === 0) {
    return null;
  }
  return <span className="badge badge-oxblood">{plural(daysOverdue, 'day')} overdue</span>;
}
