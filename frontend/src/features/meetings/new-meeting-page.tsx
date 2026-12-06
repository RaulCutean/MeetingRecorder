import { ArrowLeft, Circle, Mic, Square, Upload } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { api } from '../../core/api.ts';
import { ErrorMessage, PageHeader } from '../../shared/page.tsx';
import { useAudioRecorder } from './use-audio-recorder.ts';

type AudioSource = 'upload' | 'record';

function formatElapsed(elapsedMs: number): string {
  const totalSeconds = Math.floor(elapsedMs / 1000);
  return `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, '0')}`;
}

const AUDIO_PANEL =
  'flex min-h-44 flex-col items-center justify-center gap-3 rounded-xl border border-dashed bg-background/50 px-6 py-8 text-center text-sm text-muted-foreground';

function PanelIcon({ children }: { children: ReactNode }) {
  return <span className="grid size-11 place-items-center rounded-xl border bg-card [&_svg]:size-5">{children}</span>;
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
      <Button asChild variant="ghost" size="sm" className="mb-4 -ml-2 text-muted-foreground">
        <Link to="/meetings">
          <ArrowLeft />
          Meetings
        </Link>
      </Button>
      <PageHeader
        title="New meeting"
        description="Upload a recording or record one here. Transcription starts right after."
      />

      <Card className="max-w-2xl">
        <form onSubmit={handleSubmit}>
          <CardContent className="grid gap-6">
            <div className="grid gap-2">
              <Label htmlFor="meeting-title">Title</Label>
              <Input
                id="meeting-title"
                placeholder="e.g. Sprint planning, week 10"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                required
              />
            </div>

            <div className="grid gap-2">
              <Label>Audio</Label>
              <Tabs value={audioSource} onValueChange={(value) => setAudioSource(value as AudioSource)}>
                <TabsList>
                  <TabsTrigger value="upload" disabled={recorder.isRecording}>
                    <Upload />
                    Upload a file
                  </TabsTrigger>
                  <TabsTrigger value="record">
                    <Mic />
                    Record here
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="upload">
                  <label
                    className={`${AUDIO_PANEL} cursor-pointer transition-colors hover:border-primary/50 hover:bg-primary/5 focus-within:border-primary/50`}
                  >
                    <input
                      className="sr-only"
                      type="file"
                      accept="audio/*"
                      onChange={(event) => setUploadedFile(event.target.files?.[0] ?? null)}
                    />
                    <PanelIcon>
                      <Upload />
                    </PanelIcon>
                    {uploadedFile ? (
                      <span className="font-medium text-foreground">{uploadedFile.name}</span>
                    ) : (
                      <span>
                        <span className="font-medium text-foreground">Choose an audio file</span> or drop it here
                      </span>
                    )}
                    <span className="text-xs">mp3, wav, m4a, webm</span>
                  </label>
                </TabsContent>

                <TabsContent value="record">
                  <div className={AUDIO_PANEL}>
                    {recorder.isRecording ? (
                      <>
                        <span className="flex items-center gap-3">
                          <span className="size-2.5 animate-pulse rounded-full bg-red-500 shadow-[0_0_12px_var(--color-red-500)]" />
                          <span className="font-mono text-2xl text-foreground tabular-nums">
                            {formatElapsed(recorder.elapsedMs)}
                          </span>
                        </span>
                        <Button type="button" variant="outline" onClick={recorder.stop}>
                          <Square className="fill-current" />
                          Stop
                        </Button>
                      </>
                    ) : (
                      <>
                        {recorder.audioFileUrl ? (
                          <audio className="h-10 w-full" controls src={recorder.audioFileUrl} />
                        ) : (
                          <PanelIcon>
                            <Mic />
                          </PanelIcon>
                        )}
                        <Button type="button" variant="outline" onClick={recorder.start}>
                          <Circle className="fill-red-500 text-red-500" />
                          {recorder.audioFile ? 'Record again' : 'Start recording'}
                        </Button>
                      </>
                    )}
                    {recorder.error && <ErrorMessage>{recorder.error}</ErrorMessage>}
                  </div>
                </TabsContent>
              </Tabs>
            </div>

            {error && <ErrorMessage>{error}</ErrorMessage>}
          </CardContent>
          <CardFooter className="mt-6 gap-2 border-t py-4">
            <Button type="submit" disabled={!canSubmit}>
              {isSubmitting ? 'Uploading…' : 'Upload meeting'}
            </Button>
            <Button asChild variant="ghost">
              <Link to="/meetings">Cancel</Link>
            </Button>
          </CardFooter>
        </form>
      </Card>
    </>
  );
}
