'use client';

import TranscriptDisplay from "./TranscriptDisplay";
import SpeakButton from "./SpeakButton";
import { useStreamingPipeline } from "@/hooks/useStreamingPipeline";

const statusCopy: Record<string, string> = {
  idle: "Idle",
  listening: "Listening",
  translating: "Translating",
  speaking: "Speaking",
  error: "Error"
};

export default function ConversationUI() {
  const {
    start,
    stop,
    status,
    transcript,
    interimText,
    translation,
    detectedLanguage,
    isConnected,
    error
  } = useStreamingPipeline();

  const isRunning =
    isConnected || status === "translating" || status === "speaking";

  const toggleStreaming = () => {
    if (isConnected) {
      stop();
    } else {
      start();
    }
  };

  return (
    <div className="space-y-6">
      <section className="glass rounded-3xl border border-white/5 px-6 py-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-slate-300">
              Streaming Mode
            </p>
            <h3 className="text-2xl font-semibold">
              Live English ↔ Mandarin translation
            </h3>
            <p className="text-slate-300">
              Starts translating mid-sentence while you speak.
            </p>
          </div>
          <div
            className={`rounded-full px-4 py-2 text-sm font-semibold ${
              detectedLanguage
                ? "bg-white/10 text-white"
                : "bg-white/5 text-slate-200"
            }`}
          >
            {detectedLanguage
              ? `Detected: ${
                  detectedLanguage === "en" ? "English" : "Mandarin"
                }`
              : "Auto-detecting language"}
          </div>
        </div>

        <div className="mt-5">
          <TranscriptDisplay
            sourceLabel="Transcript"
            targetLabel="Translation"
            transcript={transcript}
            translation={translation}
            interimText={interimText}
            isListening={status === "listening"}
            status={statusCopy[status] ?? status}
          />
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-200">
            <div className="text-xs uppercase tracking-wide text-slate-400">
              Status
            </div>
            <div className="text-lg font-semibold">
              {statusCopy[status] ?? status}
            </div>
          </div>

          <div className="w-full sm:w-auto">
            <SpeakButton
              label={isConnected ? "Stop streaming" : "Start streaming"}
              hint={
                isConnected
                  ? "Disconnect microphone and stop translation"
                  : "Connect mic and begin live translation"
              }
              active={isConnected}
              onPress={toggleStreaming}
              onRelease={toggleStreaming}
            />
          </div>
        </div>
      </section>

      {error ? (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-100">
          {error}
        </div>
      ) : null}

      <section className="rounded-3xl border border-white/5 bg-white/5 px-6 py-5 text-slate-200">
        <p className="text-sm uppercase tracking-[0.2em] text-slate-300">
          What to expect
        </p>
        <ul className="mt-2 space-y-2 text-sm">
          <li>• Real-time transcript updates while you speak</li>
          <li>• Automatic language detection (English ↔ Mandarin)</li>
          <li>• Streaming translation and synthesized playback</li>
        </ul>
        {isRunning ? (
          <p className="mt-2 text-emerald-200">
            Connected — start talking and watch the text appear.
          </p>
        ) : (
          <p className="mt-2 text-slate-300">
            Press start to open the microphone and begin streaming.
          </p>
        )}
      </section>
    </div>
  );
}
