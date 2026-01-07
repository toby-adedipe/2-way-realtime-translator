'use client';

import { useCallback, useMemo, useRef, useState } from "react";
import { useAudioStream } from "./useAudioStream";
import { useVoiceDetection } from "./useVoiceDetection";

type Language = "en" | "zh";

type HistoryItem = {
  id: string;
  speaker: Language;
  transcript: string;
  translation: string;
  createdAt: number;
};

type Status =
  | "idle"
  | "listening"
  | "transcribing"
  | "translating"
  | "speaking"
  | "error";

const directions: Record<Language, { source: Language; target: Language }> = {
  en: { source: "en", target: "zh" },
  zh: { source: "zh", target: "en" }
};

export function useRealtimeTranslation() {
  const { start, stop, isRecording, stream } = useAudioStream();
  const { isSpeaking, level } = useVoiceDetection(stream);
  const recordedChunks = useRef<Blob[]>([]);
  const [transcript, setTranscript] = useState("");
  const [translation, setTranslation] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [direction, setDirection] = useState<Language>("en");
  const [history, setHistory] = useState<HistoryItem[]>([]);

  const resetBuffers = useCallback(() => {
    recordedChunks.current = [];
    setTranscript("");
    setTranslation("");
    setError(null);
  }, []);

  const playSynthesizedSpeech = useCallback(
    async (text: string, targetLanguage: Language) => {
      if (!text) return;
      const voice = "alloy";
      const response = await fetch("/api/synthesize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          voice
        })
      });

      if (!response.ok) {
        throw new Error("Failed to synthesize speech.");
      }

      const arrayBuffer = await response.arrayBuffer();
      const audioBlob = new Blob([arrayBuffer], { type: "audio/mpeg" });
      const url = URL.createObjectURL(audioBlob);
      const audio = new Audio(url);
      await audio.play();
      audio.onended = () => {
        URL.revokeObjectURL(url);
      };
    },
    []
  );

  const beginTurn = useCallback(
    async (speaker: Language) => {
      if (isRecording) return;
      resetBuffers();
      setStatus("listening");
      setDirection(speaker);

      try {
        await start({
          onChunk: (chunk) => {
            recordedChunks.current.push(chunk);
          }
        });
      } catch (err: any) {
        console.error(err);
        setError(err?.message ?? "Microphone access failed.");
        setStatus("error");
      }
    },
    [isRecording, resetBuffers, start]
  );

  const stopTurn = useCallback(async () => {
    if (!isRecording && recordedChunks.current.length === 0) return;

    await stop();
    if (!recordedChunks.current.length) {
      setStatus("idle");
      return;
    }

    const audioBlob = new Blob(recordedChunks.current, {
      type: "audio/webm"
    });

    setStatus("transcribing");
    const form = new FormData();
    form.append("audio", audioBlob, "speech.webm");
    form.append("sourceLanguage", directions[direction].source);

    try {
      const transcriptionRes = await fetch("/api/transcribe", {
        method: "POST",
        body: form
      });

      if (!transcriptionRes.ok) {
        throw new Error("Failed to transcribe audio.");
      }

      const transcription = await transcriptionRes.json();
      const transcriptText: string = transcription.transcript ?? "";
      setTranscript(transcriptText);

      if (!transcriptText) {
        setStatus("idle");
        return;
      }

      setStatus("translating");
      const translationRes = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: transcriptText,
          sourceLanguage: directions[direction].source,
          targetLanguage: directions[direction].target
        })
      });

      if (!translationRes.ok || !translationRes.body) {
        throw new Error("Failed to stream translation.");
      }

      const reader = translationRes.body.getReader();
      const decoder = new TextDecoder();
      let translationText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        translationText += decoder.decode(value, { stream: true });
        setTranslation(translationText);
      }

      setStatus("speaking");
      await playSynthesizedSpeech(translationText, directions[direction].target);

      const id = crypto.randomUUID();
      setHistory((prev) => [
        {
          id,
          speaker: directions[direction].source,
          transcript: transcriptText,
          translation: translationText,
          createdAt: Date.now()
        },
        ...prev
      ]);
      setStatus("idle");
    } catch (err: any) {
      console.error(err);
      setError(err?.message ?? "Unexpected error");
      setStatus("error");
    } finally {
      recordedChunks.current = [];
    }
  }, [direction, isRecording, playSynthesizedSpeech, stop]);

  const isBusy = useMemo(
    () => status !== "idle" && status !== "error",
    [status]
  );

  return {
    beginTurn,
    stopTurn,
    isRecording,
    isSpeaking,
    level,
    transcript,
    translation,
    status,
    isBusy,
    error,
    direction,
    history
  };
}
