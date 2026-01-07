'use client';

import AudioWaveform from "./AudioWaveform";
import SpeakButton from "./SpeakButton";
import TranscriptDisplay from "./TranscriptDisplay";

type Props = {
  active: boolean;
  onPress: () => void;
  onRelease: () => void;
  transcript: string;
  translation: string;
  status?: string;
  isSpeaking: boolean;
  level: number;
  busy?: boolean;
  sourceLabel?: string;
  targetLabel?: string;
};

export default function PersonAPanel({
  active,
  onPress,
  onRelease,
  transcript,
  translation,
  status,
  isSpeaking,
  level,
  busy,
  sourceLabel = "English transcript",
  targetLabel = "Mandarin translation"
}: Props) {
  return (
    <div
      className={`glass rounded-3xl border p-5 sm:p-6 transition-all ${
        active ? "border-azure shadow-glow" : "border-white/5"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm uppercase tracking-[0.2em] text-slate-300">
            Person A
          </p>
          <h2 className="text-2xl font-semibold">English Speaker</h2>
          <p className="text-slate-300">Translate to Mandarin</p>
        </div>
        <div
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            active ? "bg-azure/20 text-azure" : "bg-white/10 text-white"
          }`}
        >
          🇺🇸 EN → 🇨🇳 ZH
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between">
        <AudioWaveform level={level} isSpeaking={isSpeaking && active} />
        {status ? (
          <div className="text-sm uppercase tracking-wide text-slate-300">
            {status}
          </div>
        ) : null}
      </div>

      <div className="mt-4">
        <SpeakButton
          label="Tap to speak English"
          hint="Click again to stop and translate to Mandarin"
          active={active}
          disabled={busy && !active}
          onPress={onPress}
          onRelease={onRelease}
        />
      </div>

      <TranscriptDisplay
        sourceLabel={sourceLabel}
        targetLabel={targetLabel}
        transcript={transcript}
        translation={translation}
        status={status}
      />
    </div>
  );
}
