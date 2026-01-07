'use client';

type Props = {
  sourceLabel: string;
  targetLabel: string;
  transcript: string;
  translation: string;
  status?: string;
  interimText?: string;
  isListening?: boolean;
};

export default function TranscriptDisplay({
  sourceLabel,
  targetLabel,
  transcript,
  translation,
  status,
  interimText,
  isListening
}: Props) {
  return (
    <div className="mt-4 rounded-xl border border-white/10 bg-white/5 px-4 py-3">
      <div className="flex items-center justify-between text-sm text-slate-300">
        <span>{sourceLabel}</span>
        {status ? (
          <span className="rounded-full bg-white/10 px-3 py-1 text-xs uppercase tracking-wide">
            {status}
          </span>
        ) : null}
      </div>
      <div className="mt-1 min-h-[48px] text-lg leading-relaxed text-white">
        <p className="inline">{transcript || "Waiting for speech..."}</p>
        {interimText ? (
          <span className="ml-2 italic text-slate-300">{interimText}</span>
        ) : null}
        {isListening && !interimText ? (
          <span className="ml-2 animate-pulse text-slate-400">...</span>
        ) : null}
      </div>
      <div className="divider my-3 h-px w-full" />
      <div className="flex items-center justify-between text-sm text-slate-300">
        <span>{targetLabel}</span>
      </div>
      <p className="mt-1 min-h-[48px] text-lg leading-relaxed text-amber-100">
        {translation || "Translation will appear here."}
      </p>
    </div>
  );
}
