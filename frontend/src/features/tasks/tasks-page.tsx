import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../../core/api.ts';
import { useAuth } from '../../core/auth.tsx';
import { countDaysOverdue, formatDate } from '../../core/dates.ts';
import { useLoad } from '../../core/hooks.ts';
import type { TaskResponse } from '../../core/models.ts';
import { useUsers } from '../../core/use-users.ts';
import { Person } from '../../shared/avatar.tsx';
import { OverdueBadge, StatusBadge } from '../../shared/status-badge.tsx';

type TaskFilter = 'all' | 'overdue' | 'unassigned' | 'mine';

const FILTER_LABELS: Record<TaskFilter, string> = {
  all: 'All',
  overdue: 'Overdue',
  unassigned: 'Unassigned',
  mine: 'Mine',
};

/** Open tasks first, earliest due date first, tasks without a due date last. */
function compareTasks(first: TaskResponse, second: TaskResponse): number {
  if (first.status !== second.status) {
    return first.status === 'OPEN' ? -1 : 1;
  }
  return (first.dueDate ?? '9999-12-31').localeCompare(second.dueDate ?? '9999-12-31');
}

export function TasksPage() {
  const { user } = useAuth();
  const { findUser } = useUsers();
  const [filter, setFilter] = useState<TaskFilter>('all');
  const tasks = useLoad(() => api.getTasks(), []);
  const meetings = useLoad(() => api.getMeetings(), []);
  const meetingTitles = useMemo(
    () => new Map((meetings.data ?? []).map((meeting) => [meeting.meetingId, meeting.title])),
    [meetings.data],
  );

  const matchers: Record<TaskFilter, (task: TaskResponse) => boolean> = {
    all: () => true,
    overdue: (task) => task.status === 'OPEN' && countDaysOverdue(task.dueDate) > 0,
    unassigned: (task) => task.status === 'OPEN' && task.ownerId === null,
    mine: (task) => task.ownerId === user?.userId,
  };
  const allTasks = tasks.data ?? [];
  const visibleTasks = allTasks.filter(matchers[filter]).sort(compareTasks);

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Tasks</h1>
          <p className="page-subtitle">Everything agreed in meetings, open tasks first.</p>
        </div>
      </header>

      <div className="segmented" role="group" aria-label="Filter tasks">
        {(Object.keys(FILTER_LABELS) as TaskFilter[]).map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={filter === option}
            onClick={() => setFilter(option)}
          >
            {FILTER_LABELS[option]}
            <span className="segment-count">{allTasks.filter(matchers[option]).length}</span>
          </button>
        ))}
      </div>

      {tasks.error && <p className="error">{tasks.error}</p>}
      {tasks.data &&
        (visibleTasks.length === 0 ? (
          <p className="empty">No tasks here.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Task</th>
                <th>Owner</th>
                <th>Due</th>
                <th>Meeting</th>
              </tr>
            </thead>
            <tbody>
              {visibleTasks.map((task) => (
                <tr key={task.taskId} className={task.status === 'DONE' ? 'is-done' : ''}>
                  <td className="task-title">{task.title}</td>
                  <td>
                    <Person user={findUser(task.ownerId)} />
                  </td>
                  <td className="task-due">
                    <span className="muted">{task.dueDate ? formatDate(task.dueDate) : '—'}</span>
                    <OverdueBadge dueDate={task.dueDate} isOpen={task.status === 'OPEN'} />
                    {task.status === 'DONE' && <StatusBadge status="DONE" />}
                  </td>
                  <td>
                    <Link className="subtle-link" to={`/meetings/${task.meetingId}`}>
                      {meetingTitles.get(task.meetingId) ?? 'Meeting'}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ))}
    </>
  );
}
