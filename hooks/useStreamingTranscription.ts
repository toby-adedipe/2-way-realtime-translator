'use client';

import { useCallback, useEffect, useRef, useState } from "react";
import type { TranscriptMessage } from "@/lib/deepgram";

type TranscriptCallback = (
  text: string,
  isFinal: boolean,
  language: TranscriptMessage["language"]
) => void;

export function useStreamingTranscription(onTranscript: TranscriptCallback) {
  const [isConnected, setIsConnected] = useState(false);
  const [interimText, setInterimText] = useState("");
  const wsRef = useRef<WebSocket | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);

  const stopMedia = useCallback(() => {
    processorRef.current?.disconnect();
    processorRef.current = null;

    sourceRef.current?.disconnect();
    sourceRef.current = null;

    audioContextRef.current?.close();
    audioContextRef.current = null;

    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  const floatTo16BitPCM = useCallback((input: Float32Array) => {
    const output = new Int16Array(input.length);
    for (let i = 0; i < input.length; i += 1) {
      const clamped = Math.max(-1, Math.min(1, input[i]));
      output[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
    }
    return output;
  }, []);

  const resampleLinear = useCallback(
    (input: Float32Array, inputSampleRate: number, outputSampleRate: number) => {
      if (inputSampleRate === outputSampleRate) return input;
      const sampleRateRatio = inputSampleRate / outputSampleRate;
      const outputLength = Math.round(input.length / sampleRateRatio);
      const output = new Float32Array(outputLength);

      for (let i = 0; i < outputLength; i += 1) {
        const origin = i * sampleRateRatio;
        const left = Math.floor(origin);
        const right = Math.min(left + 1, input.length - 1);
        const weight = origin - left;
        output[i] = input[left] * (1 - weight) + input[right] * weight;
      }

      return output;
    },
    []
  );

  const disconnect = useCallback(() => {
    stopMedia();

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.close();
    }

    wsRef.current = null;
    setIsConnected(false);
    setInterimText("");
  }, [stopMedia]);

  const connect = useCallback(async () => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) return;

    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error("Microphone access is not available in this browser.");
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        sampleRate: 16000,
        channelCount: 1
      }
    });

    streamRef.current = stream;

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const ws = new WebSocket(
      `${protocol}//${window.location.host}/api/stream-transcribe`
    );
    wsRef.current = ws;

    ws.onopen = () => {
      setIsConnected(true);
      const audioContext = new AudioContext();
      audioContextRef.current = audioContext;

      const source = audioContext.createMediaStreamSource(stream);
      sourceRef.current = source;

      const processor = audioContext.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      processor.onaudioprocess = (event) => {
        if (ws.readyState !== WebSocket.OPEN) return;
        const input = event.inputBuffer.getChannelData(0);
        const resampled = resampleLinear(input, audioContext.sampleRate, 16000);
        const int16 = floatTo16BitPCM(resampled);
        ws.send(int16.buffer);
      };

      source.connect(processor);
      processor.connect(audioContext.destination);
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data) as
        | TranscriptMessage
        | { type: "error"; message: string };

      if (data.type === "transcript") {
        if (data.isFinal) {
          setInterimText("");
          onTranscript(data.text, true, data.language);
        } else {
          setInterimText(data.text);
          onTranscript(data.text, false, data.language);
        }
      } else if (data.type === "error") {
        console.error("Streaming transcription error:", data.message);
        disconnect();
      }
    };

    ws.onclose = () => {
      disconnect();
    };

    ws.onerror = (event) => {
      console.error("WebSocket error", event);
      disconnect();
    };
  }, [disconnect, onTranscript]);

  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  return {
    connect,
    disconnect,
    isConnected,
    interimText
  };
}
