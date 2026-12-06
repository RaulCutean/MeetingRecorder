const DAY_MS = 24 * 60 * 60 * 1000;

function toIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

function parseIsoDate(isoDate: string): Date {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function todayIsoDate(): string {
  return toIsoDate(new Date());
}

export function addDays(isoDate: string, days: number): string {
  const date = parseIsoDate(isoDate);
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
}

export function daysAgoInstant(days: number): string {
  return new Date(Date.now() - days * DAY_MS).toISOString();
}

/** Whole days past the due date; 0 when not due yet or there is no due date. */
export function countDaysOverdue(dueDate: string | null): number {
  if (!dueDate) {
    return 0;
  }
  const days = Math.round((parseIsoDate(todayIsoDate()).getTime() - parseIsoDate(dueDate).getTime()) / DAY_MS);
  return Math.max(0, days);
}

/** Formats a date (`2026-12-06`) or an instant (`2026-12-06T10:00:00Z`) as `6 Dec 2026`. */
export function formatDate(value: string): string {
  const date = value.length === 10 ? parseIsoDate(value) : new Date(value);
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}
