import { Link, useParams } from 'react-router';
import { api } from '../../core/api.ts';
import { formatDate, plural } from '../../core/dates.ts';
import { useInterval, useLoad } from '../../core/hooks.ts';
import { useUsers } from '../../core/use-users.ts';
import { Person } from '../../shared/avatar.tsx';
import { ArrowLeftIcon } from '../../shared/icons.tsx';
import { OverdueBadge, StatusBadge } from '../../shared/status-badge.tsx';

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
      <Link className="back-link" to="/meetings">
        <ArrowLeftIcon size={14} />
        Meetings
      </Link>
      {meeting.error && <p className="error">{meeting.error}</p>}
      {meeting.data && (
        <>
          <header className="page-header">
            <div>
              <p className="page-meta">{formatDate(meeting.data.createdAt)}</p>
              <h1>{meeting.data.title}</h1>
            </div>
            <StatusBadge status={meeting.data.status} />
          </header>

          {audioFileUrl.data && (
            <div className="card audio-card">
              <audio controls src={audioFileUrl.data} />
            </div>
          )}

          {isProcessing && (
            <div className="notice processing">
              <span className="pulse" aria-hidden="true" />
              <div>
                <strong>Transcribing the audio and extracting tasks.</strong>
                <p className="muted">This page updates by itself when they are ready.</p>
              </div>
            </div>
          )}

          {isReady && (
            <>
              <section className="section">
                <h2>
                  Tasks
                  {tasks.data && <span className="muted section-count">{plural(tasks.data.length, 'task')}</span>}
                </h2>
                {tasks.data?.length === 0 && <p className="empty">No tasks were found in this meeting.</p>}
                {tasks.data && tasks.data.length > 0 && (
                  <ul className="list">
                    {tasks.data.map((task) => (
                      <li key={task.taskId} className="list-row task-row">
                        <span className={task.status === 'DONE' ? 'muted' : 'list-title'}>{task.title}</span>
                        <Person user={findUser(task.ownerId)} />
                        <span className="task-due">
                          <span className="muted">{task.dueDate ? formatDate(task.dueDate) : '—'}</span>
                          <OverdueBadge dueDate={task.dueDate} isOpen={task.status === 'OPEN'} />
                          {task.status === 'DONE' && <StatusBadge status="DONE" />}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="section">
                <h2>Transcript</h2>
                {transcript.data ? (
                  <pre className="transcript">{transcript.data.content}</pre>
                ) : (
                  transcript.data === null && <p className="empty">No transcript yet.</p>
                )}
              </section>
            </>
          )}
        </>
      )}
    </>
  );
}
