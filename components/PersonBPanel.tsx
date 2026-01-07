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

export default function PersonBPanel({
  active,
  onPress,
  onRelease,
  transcript,
  translation,
  status,
  isSpeaking,
  level,
  busy,
  sourceLabel = "Mandarin transcript",
  targetLabel = "English translation"
}: Props) {
  return (
    <div
      className={`glass rounded-3xl border p-5 sm:p-6 transition-all ${
        active ? "border-ember shadow-glow" : "border-white/5"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm uppercase tracking-[0.2em] text-slate-300">
            Person B
          </p>
          <h2 className="text-2xl font-semibold">Mandarin Speaker</h2>
          <p className="text-slate-300">Translate to English</p>
        </div>
        <div
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            active ? "bg-ember/20 text-ember" : "bg-white/10 text-white"
          }`}
        >
          🇨🇳 ZH → 🇺🇸 EN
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
          label="点击开始说中文"
          hint="再次点击停止并翻译成英文"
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
