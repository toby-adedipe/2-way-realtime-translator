'use client';

import TranscriptDisplay from "./TranscriptDisplay";
import { useStreamingPipeline } from "@/hooks/useStreamingPipeline";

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

  const toggleStreaming = () => {
    if (isConnected) {
      stop();
    } else {
      start();
    }
  };

  const isActive = isConnected || status === "translating" || status === "speaking";

  return (
    <div className="space-y-8">
      {/* Main Button */}
      <button
        onClick={toggleStreaming}
        className={`group relative w-full rounded-2xl border transition-all duration-300 ${
          isActive
            ? "border-azure/50 bg-azure/10"
            : "border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.04]"
        }`}
      >
        <div className="flex items-center gap-5 px-6 py-5">
          {/* Mic Icon */}
          <div
            className={`relative flex h-14 w-14 items-center justify-center rounded-xl transition-all duration-300 ${
              isActive
                ? "bg-azure text-white"
                : "bg-white/10 text-slate-300 group-hover:bg-white/15"
            }`}
          >
            {isActive ? (
              <div className="flex items-center gap-0.5">
                {[0, 1, 2, 3].map((i) => (
                  <span
                    key={i}
                    className="wave-bar h-5 w-1 rounded-full bg-white"
                    style={{ animationDelay: `${i * 0.15}s` }}
                  />
                ))}
              </div>
            ) : (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <line x1="12" x2="12" y1="19" y2="22" />
              </svg>
            )}
            {isActive && (
              <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-azure ring-4 ring-[#0c1117]">
                <span className="absolute inset-0 animate-ping rounded-full bg-azure" />
              </span>
            )}
          </div>

          {/* Text */}
          <div className="flex-1 text-left">
            <div className="text-lg font-medium text-white">
              {isActive ? "Listening..." : "Start Translating"}
            </div>
            <div className="text-sm text-slate-400">
              {isActive
                ? detectedLanguage
                  ? `${detectedLanguage === "en" ? "English" : "中文"} detected`
                  : "Detecting language..."
                : "English ↔ 中文"}
            </div>
          </div>

          {/* Stop indicator */}
          {isActive && (
            <div className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Tap to stop
            </div>
          )}
        </div>
      </button>

      {/* Transcript Area */}
      <TranscriptDisplay
        transcript={transcript}
        translation={translation}
        interimText={interimText}
        isListening={status === "listening"}
        detectedLanguage={detectedLanguage}
      />

      {/* Error */}
      {error && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}
    </div>
  );
}
