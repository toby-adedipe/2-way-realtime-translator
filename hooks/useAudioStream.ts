'use client';

import { useCallback, useEffect, useRef, useState } from "react";

type StartOptions = {
  onChunk?: (chunk: Blob) => void;
  mimeType?: string;
  chunkDurationMs?: number;
  streaming?: boolean;
};

export function useAudioStream() {
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const stopResolverRef = useRef<(() => void) | null>(null);
  const [isRecording, setIsRecording] = useState(false);

  const cleanup = useCallback(() => {
    recorderRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setIsRecording(false);
    if (stopResolverRef.current) {
      stopResolverRef.current();
      stopResolverRef.current = null;
    }
  }, []);

  const start = useCallback(
    async ({
      onChunk,
      mimeType = "audio/webm",
      chunkDurationMs = 300,
      streaming = false
    }: StartOptions = {}) => {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Microphone access is not available in this browser.");
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true }
      });

      const recorder = new MediaRecorder(stream, {
        mimeType: streaming ? "audio/webm;codecs=opus" : mimeType
      });
      streamRef.current = stream;
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0 && onChunk) {
          onChunk(event.data);
        }
      };

      recorder.onstop = () => cleanup();
      recorder.onerror = () => cleanup();

      recorder.start(streaming ? 100 : chunkDurationMs);
      setIsRecording(true);
    },
    [cleanup]
  );

  const stop = useCallback(() => {
    if (!recorderRef.current) return Promise.resolve();
    return new Promise<void>((resolve) => {
      stopResolverRef.current = resolve;
      recorderRef.current?.stop();
    });
  }, []);

  useEffect(() => {
    return () => {
      recorderRef.current?.stop();
      cleanup();
    };
  }, [cleanup]);

  return {
    start,
    stop,
    isRecording,
    stream: streamRef.current
  };
}
