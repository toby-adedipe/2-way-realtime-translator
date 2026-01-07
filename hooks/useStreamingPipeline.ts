'use client';

import { useCallback, useEffect, useRef, useState } from "react";
import { AudioPlaybackQueue } from "@/lib/audio-queue";
import { useStreamingTranscription } from "./useStreamingTranscription";

type Status = "idle" | "listening" | "translating" | "speaking" | "error";

export function useStreamingPipeline() {
  const [status, setStatus] = useState<Status>("idle");
  const [transcript, setTranscript] = useState("");
  const [translation, setTranslation] = useState("");
  const [detectedLanguage, setDetectedLanguage] = useState<"en" | "zh" | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  const translationQueueRef = useRef<string[]>([]);
  const isProcessingRef = useRef(false);
  const detectedLanguageRef = useRef<"en" | "zh" | null>(null);
  const playbackQueueRef = useRef<AudioPlaybackQueue | null>(null);
  const isConnectedRef = useRef(false);

  const getPlaybackQueue = useCallback(() => {
    if (!playbackQueueRef.current) {
      playbackQueueRef.current = new AudioPlaybackQueue();
    }
    return playbackQueueRef.current;
  }, []);

  const translateAndSpeak = useCallback(
    async (text: string, sourceLang: "en" | "zh") => {
      const targetLang = sourceLang === "en" ? "zh" : "en";

      setError(null);
      setStatus("translating");
      setTranslation("");

      const translationRes = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          sourceLanguage: sourceLang,
          targetLanguage: targetLang
        })
      });

      if (!translationRes.ok || !translationRes.body) {
        throw new Error("Failed to stream translation.");
      }

      const reader = translationRes.body.getReader();
      const decoder = new TextDecoder();
      let translatedText = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        translatedText += decoder.decode(value, { stream: true });
        setTranslation(translatedText);
      }

      setStatus("speaking");

      const audioResponse = await fetch("/api/synthesize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: translatedText, voice: "alloy" })
      });

      if (!audioResponse.ok) {
        throw new Error("Failed to synthesize speech.");
      }

      const audioBuffer = await audioResponse.arrayBuffer();
      await getPlaybackQueue().enqueue(audioBuffer);
    },
    [getPlaybackQueue]
  );

  const processTranslationQueue = useCallback(async () => {
    if (isProcessingRef.current || translationQueueRef.current.length === 0) {
      return;
    }

    isProcessingRef.current = true;
    const text = translationQueueRef.current.shift()!;
    const language = detectedLanguageRef.current;
    let encounteredError = false;

    try {
      if (language) {
        await translateAndSpeak(text, language);
      }
    } catch (err: any) {
      encounteredError = true;
      console.error(err);
      setError(err?.message ?? "Streaming pipeline failed.");
      setStatus("error");
    } finally {
      isProcessingRef.current = false;
      if (translationQueueRef.current.length > 0) {
        processTranslationQueue();
      } else if (!encounteredError) {
        setStatus((prev) => {
          if (prev === "idle" || prev === "error") return prev;
          return isConnectedRef.current ? "listening" : "idle";
        });
      }
    }
  }, [translateAndSpeak]);

  const handleTranscript = useCallback(
    (text: string, isFinal: boolean, language: "en" | "zh") => {
      setDetectedLanguage(language);
      detectedLanguageRef.current = language;

      if (isFinal && text.trim()) {
        setTranscript((prev) => (prev ? `${prev} ${text}` : text));
        translationQueueRef.current.push(text);
        processTranslationQueue();
      }
    },
    [processTranslationQueue]
  );

  const { connect, disconnect, isConnected, interimText } =
    useStreamingTranscription(handleTranscript);

  useEffect(() => {
    isConnectedRef.current = isConnected;
  }, [isConnected]);

  const start = useCallback(async () => {
    translationQueueRef.current = [];
    detectedLanguageRef.current = null;
    playbackQueueRef.current?.clear();
    isProcessingRef.current = false;
    setTranscript("");
    setTranslation("");
    setDetectedLanguage(null);
    setError(null);
    setStatus("listening");

    try {
      await connect();
    } catch (err: any) {
      console.error(err);
      setError(err?.message ?? "Microphone access failed.");
      setStatus("error");
    }
  }, [connect]);

  const stop = useCallback(() => {
    translationQueueRef.current = [];
    playbackQueueRef.current?.clear();
    isProcessingRef.current = false;
    disconnect();
    setStatus("idle");
    setError(null);
  }, [disconnect]);

  return {
    start,
    stop,
    status,
    transcript,
    interimText,
    translation,
    detectedLanguage,
    isConnected,
    error
  };
}
