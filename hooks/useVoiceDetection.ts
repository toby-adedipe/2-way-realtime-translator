'use client';

import { useEffect, useRef, useState } from "react";
import { isVoiceActive, rootMeanSquare } from "@/lib/vad";

type Options = {
  threshold?: number;
  minSpeakingMs?: number;
  silenceDurationMs?: number;
};

export function useVoiceDetection(
  stream: MediaStream | null,
  {
    threshold = 0.025,
    minSpeakingMs = 200,
    silenceDurationMs = 350
  }: Options = {}
) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [level, setLevel] = useState(0);
  const rafRef = useRef<number>();
  const startedAtRef = useRef<number | null>(null);
  const lastVoiceRef = useRef<number | null>(null);
  const speakingRef = useRef(false);

  useEffect(() => {
    if (!stream) return;

    const audioContext = new AudioContext();
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.8;

    const source = audioContext.createMediaStreamSource(stream);
    source.connect(analyser);

    const data = new Float32Array(analyser.fftSize);

    const loop = () => {
      analyser.getFloatTimeDomainData(data);
      const volume = rootMeanSquare(data);
      const active = isVoiceActive(data, threshold);

      setLevel(volume);
      const now = performance.now();

      if (active) {
        if (!startedAtRef.current) {
          startedAtRef.current = now;
        }
        lastVoiceRef.current = now;
        if (!speakingRef.current && now - startedAtRef.current >= minSpeakingMs) {
          speakingRef.current = true;
          setIsSpeaking(true);
        }
      } else if (
        speakingRef.current &&
        lastVoiceRef.current &&
        now - lastVoiceRef.current > silenceDurationMs
      ) {
        speakingRef.current = false;
        setIsSpeaking(false);
        startedAtRef.current = null;
        lastVoiceRef.current = null;
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      source.disconnect();
      analyser.disconnect();
      audioContext.close();
      startedAtRef.current = null;
      lastVoiceRef.current = null;
      speakingRef.current = false;
      setIsSpeaking(false);
      setLevel(0);
    };
  }, [stream, threshold, minSpeakingMs, silenceDurationMs]);

  return { isSpeaking, level };
}
