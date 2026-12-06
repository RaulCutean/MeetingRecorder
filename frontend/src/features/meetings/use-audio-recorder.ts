import { useEffect, useRef, useState } from 'react';

export interface AudioRecorder {
  isRecording: boolean;
  elapsedMs: number;
  audioFile: File | null;
  audioFileUrl: string | null;
  error: string | null;
  start: () => Promise<void>;
  stop: () => void;
}

/** Records from the microphone with the browser's MediaRecorder and returns the result as a File. */
export function useAudioRecorder(): AudioRecorder {
  const [isRecording, setIsRecording] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioFileUrl, setAudioFileUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const startedAtRef = useRef(0);

  useEffect(() => {
    if (!isRecording) {
      return;
    }
    const intervalId = window.setInterval(() => setElapsedMs(Date.now() - startedAtRef.current), 250);
    return () => window.clearInterval(intervalId);
  }, [isRecording]);

  // Releases the microphone if the page is left mid-recording.
  useEffect(() => () => recorderRef.current?.stream.getTracks().forEach((track) => track.stop()), []);

  async function start(): Promise<void> {
    setError(null);
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setError('The microphone is unavailable or access was denied.');
      return;
    }
    const recorder = new MediaRecorder(stream);
    const chunks: Blob[] = [];
    recorder.ondataavailable = (event) => chunks.push(event.data);
    recorder.onstop = () => {
      stream.getTracks().forEach((track) => track.stop());
      const type = recorder.mimeType || 'audio/webm';
      const extension = type.includes('ogg') ? 'ogg' : type.includes('mp4') ? 'm4a' : 'webm';
      const file = new File([new Blob(chunks, { type })], `meeting-audio.${extension}`, { type });
      setAudioFile(file);
      setAudioFileUrl(URL.createObjectURL(file));
      setIsRecording(false);
    };
    recorderRef.current = recorder;
    startedAtRef.current = Date.now();
    setAudioFile(null);
    setAudioFileUrl(null);
    setElapsedMs(0);
    recorder.start();
    setIsRecording(true);
  }

  function stop(): void {
    recorderRef.current?.stop();
  }

  return { isRecording, elapsedMs, audioFile, audioFileUrl, error, start, stop };
}
