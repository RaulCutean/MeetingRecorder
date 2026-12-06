import { ArrowLeft, CheckSquare, FileText } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { api } from '../../core/api.ts';
import { formatDate, plural } from '../../core/dates.ts';
import { useInterval, useLoad } from '../../core/hooks.ts';
import { useUsers } from '../../core/use-users.ts';
import { EmptyState, ErrorMessage, PageHeader, PulseDot, SectionTitle } from '../../shared/page.tsx';
import { OverdueBadge, StatusBadge } from '../../shared/status-badge.tsx';
import { Person } from '../../shared/user-avatar.tsx';

export function MeetingDetailPage() {
  const meetingId = Number(useParams().meetingId);
  const { findUser } = useUsers();
  const meeting = useLoad(() => api.getMeeting(meetingId), [meetingId]);
  const isProcessing = meeting.data?.status === 'PROCESSING';
  const isReady = meeting.data?.status === 'READY';
  useInterval(meeting.reload, 2000, isProcessing);

  // The transcript comes from meeting-api and the tasks from task-api; the page puts them together.
  const transcript = useLoad(
    () => (isReady ? api.findTranscript(meetingId) : Promise.resolve(null)),
    [meetingId, isReady],
  );
  const tasks = useLoad(
    () => (isReady ? api.getTasks(meetingId) : Promise.resolve([])),
    [meetingId, isReady],
  );
  const audioFileUrl = useLoad(() => api.findAudioFileUrl(meetingId), [meetingId]);

  return (
    <>
      <Button asChild variant="ghost" size="sm" className="mb-4 -ml-2 text-muted-foreground">
        <Link to="/meetings">
          <ArrowLeft />
          Meetings
        </Link>
      </Button>

      {meeting.error && <ErrorMessage>{meeting.error}</ErrorMessage>}
      {!meeting.data && !meeting.error && <Skeleton className="h-16 w-2/3 rounded-xl" />}
      {meeting.data && (
        <>
          <PageHeader
            meta={formatDate(meeting.data.createdAt)}
            title={meeting.data.title}
            actions={<StatusBadge status={meeting.data.status} />}
          />

          {audioFileUrl.data && (
            <Card size="sm" className="mb-6">
              <CardContent>
                <audio className="h-10 w-full" controls src={audioFileUrl.data} />
              </CardContent>
            </Card>
          )}

          {isProcessing && (
            <div className="flex items-center gap-3 rounded-xl border border-primary/25 bg-primary/10 px-4 py-3">
              <PulseDot />
              <div className="text-sm">
                <p className="font-medium">Transcribing the audio and extracting tasks.</p>
                <p className="text-muted-foreground">This page updates by itself when they are ready.</p>
              </div>
            </div>
          )}

          {isReady && (
            <div className="grid gap-10">
              <section>
                <SectionTitle count={tasks.data && plural(tasks.data.length, 'task')}>Tasks</SectionTitle>
                {tasks.data?.length === 0 && (
                  <EmptyState icon={<CheckSquare />}>No tasks were found in this meeting.</EmptyState>
                )}
                {tasks.data && tasks.data.length > 0 && (
                  <Card className="gap-0 py-0">
                    <ul className="divide-y">
                      {tasks.data.map((task) => (
                        <li
                          key={task.taskId}
                          className="grid items-center gap-2 px-4 py-3 text-sm md:grid-cols-[1fr_11rem_14rem] md:gap-4"
                        >
                          <span
                            className={cn(
                              'font-medium',
                              task.status === 'DONE' && 'text-muted-foreground line-through',
                            )}
                          >
                            {task.title}
                          </span>
                          <Person user={findUser(task.ownerId)} />
                          <span className="flex flex-wrap items-center gap-2 text-muted-foreground">
                            {task.dueDate ? formatDate(task.dueDate) : '—'}
                            <OverdueBadge dueDate={task.dueDate} isOpen={task.status === 'OPEN'} />
                            {task.status === 'DONE' && <StatusBadge status="DONE" />}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </Card>
                )}
              </section>

              <section>
                <SectionTitle>Transcript</SectionTitle>
                {transcript.data ? (
                  <Card>
                    <CardContent>
                      <p className="text-[0.925rem] leading-7 whitespace-pre-wrap text-foreground/85">
                        {transcript.data.content}
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  transcript.data === null && <EmptyState icon={<FileText />}>No transcript yet.</EmptyState>
                )}
              </section>
            </div>
          )}
        </>
      )}
    </>
  );
}
