import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../../core/api.ts';
import { formatDate } from '../../core/dates.ts';
import { useDebouncedValue, useInterval, useLoad } from '../../core/hooks.ts';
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
      <header className="page-header">
        <div>
          <p className="eyebrow">Archive</p>
          <h1>Meetings</h1>
        </div>
        <Link className="button" to="/meetings/new">
          New meeting
        </Link>
      </header>

      <input
        className="search"
        type="search"
        placeholder="Search titles and transcripts"
        aria-label="Search meetings"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />

      {meetings.error && <p className="error">{meetings.error}</p>}
      {meetings.data &&
        (meetings.data.length === 0 ? (
          <p className="empty">
            {debouncedQuery ? 'No meetings match this search.' : 'No meetings yet.'}
          </p>
        ) : (
          <ul className="list">
            {meetings.data.map((meeting) => (
              <li key={meeting.meetingId}>
                <Link className="list-row" to={`/meetings/${meeting.meetingId}`}>
                  <span className="list-title">{meeting.title}</span>
                  <span className="muted">{formatDate(meeting.createdAt)}</span>
                  <StatusBadge status={meeting.status} />
                </Link>
              </li>
            ))}
          </ul>
        ))}
    </>
  );
}
