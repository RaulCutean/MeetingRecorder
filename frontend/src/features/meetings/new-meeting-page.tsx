import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { api } from '../../core/api.ts';
import { ArrowLeftIcon, MicIcon, UploadIcon } from '../../shared/icons.tsx';
import { useAudioRecorder } from './use-audio-recorder.ts';

type AudioSource = 'upload' | 'record';

function formatElapsed(elapsedMs: number): string {
  const totalSeconds = Math.floor(elapsedMs / 1000);
  return `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, '0')}`;
}

export function NewMeetingPage() {
  const navigate = useNavigate();
  const recorder = useAudioRecorder();
  const [title, setTitle] = useState('');
  const [audioSource, setAudioSource] = useState<AudioSource>('upload');
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const audioFile = audioSource === 'upload' ? uploadedFile : recorder.audioFile;
  const canSubmit = title.trim() !== '' && audioFile !== null && !recorder.isRecording && !isSubmitting;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!audioFile) {
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      const meeting = await api.createMeeting(title.trim(), audioFile);
      navigate(`/meetings/${meeting.meetingId}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The upload failed');
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <Link className="back-link" to="/meetings">
        <ArrowLeftIcon size={14} />
        Meetings
      </Link>
      <header className="page-header">
        <div>
          <h1>New meeting</h1>
          <p className="page-subtitle">Upload a recording or record one here. Transcription starts right after.</p>
        </div>
      </header>

      <form className="form card" onSubmit={handleSubmit}>
        <label className="field">
          <span>Title</span>
          <input
            type="text"
            placeholder="e.g. Sprint planning, week 10"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            required
          />
        </label>

        <div className="field">
          <span>Audio</span>
          <div className="segmented">
            <button
              type="button"
              aria-pressed={audioSource === 'upload'}
              onClick={() => setAudioSource('upload')}
              disabled={recorder.isRecording}
            >
              Upload a file
            </button>
            <button
              type="button"
              aria-pressed={audioSource === 'record'}
              onClick={() => setAudioSource('record')}
            >
              Record here
            </button>
          </div>

          {audioSource === 'upload' ? (
            <label className="drop-zone">
              <input
                className="visually-hidden"
                type="file"
                accept="audio/*"
                onChange={(event) => setUploadedFile(event.target.files?.[0] ?? null)}
              />
              <span className="drop-zone-icon">
                <UploadIcon size={20} />
              </span>
              {uploadedFile ? (
                <span className="drop-zone-file">{uploadedFile.name}</span>
              ) : (
                <span>
                  <strong>Choose an audio file</strong> or drop it here
                </span>
              )}
              <span className="muted drop-zone-hint">mp3, wav, m4a, webm</span>
            </label>
          ) : (
            <div className="drop-zone recorder">
              {recorder.isRecording ? (
                <>
                  <span className="recorder-status">
                    <span className="recording-dot" aria-hidden="true" />
                    <span className="timer">{formatElapsed(recorder.elapsedMs)}</span>
                  </span>
                  <button type="button" className="button button-secondary" onClick={recorder.stop}>
                    Stop
                  </button>
                </>
              ) : (
                <>
                  {recorder.audioFileUrl ? (
                    <audio controls src={recorder.audioFileUrl} />
                  ) : (
                    <span className="drop-zone-icon">
                      <MicIcon size={20} />
                    </span>
                  )}
                  <button type="button" className="button button-secondary" onClick={recorder.start}>
                    {recorder.audioFile ? 'Record again' : 'Start recording'}
                  </button>
                </>
              )}
              {recorder.error && <p className="error">{recorder.error}</p>}
            </div>
          )}
        </div>

        {error && <p className="error">{error}</p>}
        <div className="form-actions">
          <button className="button" type="submit" disabled={!canSubmit}>
            {isSubmitting ? 'Uploading…' : 'Upload meeting'}
          </button>
          <Link className="button button-secondary" to="/meetings">
            Cancel
          </Link>
        </div>
      </form>
    </>
  );
}
