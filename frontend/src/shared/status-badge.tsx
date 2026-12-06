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

export function StatusBadge({ status }: { status: MeetingStatus | ProposalStatus | TaskStatus }) {
  return <span className={`badge badge-${STATUS_TONES[status]}`}>{status.charAt(0) + status.slice(1).toLowerCase()}</span>;
}

/** Shows "n days overdue" for an open task past its due date; nothing otherwise. */
export function OverdueBadge({ dueDate, isOpen }: { dueDate: string | null; isOpen: boolean }) {
  const daysOverdue = countDaysOverdue(dueDate);
  if (!isOpen || daysOverdue === 0) {
    return null;
  }
  return <span className="badge badge-danger">{plural(daysOverdue, 'day')} overdue</span>;
}
