import { CheckSquare } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import { api } from '../../core/api.ts';
import { useAuth } from '../../core/auth.tsx';
import { countDaysOverdue, formatDate } from '../../core/dates.ts';
import { useLoad } from '../../core/hooks.ts';
import type { TaskResponse } from '../../core/models.ts';
import { useUsers } from '../../core/use-users.ts';
import { EmptyState, ErrorMessage, PageHeader } from '../../shared/page.tsx';
import { OverdueBadge, StatusBadge } from '../../shared/status-badge.tsx';
import { Person } from '../../shared/user-avatar.tsx';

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
      <PageHeader title="Tasks" description="Everything agreed in meetings, open tasks first." />

      <Tabs value={filter} onValueChange={(value) => setFilter(value as TaskFilter)} className="mb-4">
        <TabsList aria-label="Filter tasks">
          {(Object.keys(FILTER_LABELS) as TaskFilter[]).map((option) => (
            <TabsTrigger key={option} value={option} className="px-3">
              {FILTER_LABELS[option]}
              <span className="text-xs text-muted-foreground tabular-nums">
                {allTasks.filter(matchers[option]).length}
              </span>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {tasks.error && <ErrorMessage>{tasks.error}</ErrorMessage>}
      {!tasks.data && !tasks.error && <Skeleton className="h-64 rounded-xl" />}
      {tasks.data &&
        (visibleTasks.length === 0 ? (
          <EmptyState icon={<CheckSquare />}>No tasks here.</EmptyState>
        ) : (
          <Card className="gap-0 py-0">
            <Table>
              <TableHeader className="bg-muted/40">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-4">Task</TableHead>
                  <TableHead>Owner</TableHead>
                  <TableHead>Due</TableHead>
                  <TableHead className="pr-4">Meeting</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleTasks.map((task) => {
                  const isDone = task.status === 'DONE';
                  return (
                    <TableRow key={task.taskId} className={cn(isDone && 'text-muted-foreground')}>
                      <TableCell className={cn('py-3 pl-4 font-medium', isDone && 'line-through')}>
                        {task.title}
                      </TableCell>
                      <TableCell>
                        <Person user={findUser(task.ownerId)} />
                      </TableCell>
                      <TableCell>
                        <span className="flex flex-wrap items-center gap-2 text-muted-foreground">
                          {task.dueDate ? formatDate(task.dueDate) : '—'}
                          <OverdueBadge dueDate={task.dueDate} isOpen={!isDone} />
                          {isDone && <StatusBadge status="DONE" />}
                        </span>
                      </TableCell>
                      <TableCell className="pr-4">
                        <Link
                          to={`/meetings/${task.meetingId}`}
                          className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                        >
                          {meetingTitles.get(task.meetingId) ?? 'Meeting'}
                        </Link>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>
        ))}
    </>
  );
}
