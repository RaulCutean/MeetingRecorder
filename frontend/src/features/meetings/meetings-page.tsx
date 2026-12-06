import { AudioLines, ChevronRight, Mic, Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '../../core/api.ts';
import { formatDate } from '../../core/dates.ts';
import { useDebouncedValue, useInterval, useLoad } from '../../core/hooks.ts';
import { EmptyState, ErrorMessage, PageHeader } from '../../shared/page.tsx';
import { StatusBadge } from '../../shared/status-badge.tsx';

export function MeetingsPage() {
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query.trim(), 300);
  const meetings = useLoad(() => api.getMeetings(debouncedQuery || undefined), [debouncedQuery]);
  const hasProcessing = meetings.data?.some((meeting) => meeting.status === 'PROCESSING') ?? false;
  // RabbitMQ stays on the server, so the page re-checks until the transcript is in.
  useInterval(meetings.reload, 2000, hasProcessing);

  return (
    <>
      <PageHeader
        title="Meetings"
        description="Recordings, transcripts and the tasks pulled from them."
        actions={
          <Button asChild>
            <Link to="/meetings/new">
              <Plus />
              New meeting
            </Link>
          </Button>
        }
      />

      <div className="relative mb-4">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          className="h-10 bg-card pl-9"
          placeholder="Search titles and transcripts"
          aria-label="Search meetings"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>

      {meetings.error && <ErrorMessage>{meetings.error}</ErrorMessage>}
      {!meetings.data && !meetings.error && (
        <div className="grid gap-2">
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} className="h-16 rounded-xl" />
          ))}
        </div>
      )}
      {meetings.data &&
        (meetings.data.length === 0 ? (
          <EmptyState icon={<Mic />}>
            {debouncedQuery ? 'No meetings match this search.' : 'No meetings yet. Record or upload your first one.'}
          </EmptyState>
        ) : (
          <Card className="gap-0 py-0">
            <ul className="divide-y">
              {meetings.data.map((meeting) => (
                <li key={meeting.meetingId}>
                  <Link
                    to={`/meetings/${meeting.meetingId}`}
                    className="group flex items-center gap-4 px-4 py-3 transition-colors hover:bg-muted/50"
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg border bg-background text-muted-foreground transition-colors group-hover:border-primary/40 group-hover:text-primary">
                      <AudioLines className="size-4" />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate font-medium">{meeting.title}</span>
                      <span className="text-xs text-muted-foreground">{formatDate(meeting.createdAt)}</span>
                    </span>
                    <StatusBadge status={meeting.status} />
                    <ChevronRight className="size-4 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        ))}
    </>
  );
}
