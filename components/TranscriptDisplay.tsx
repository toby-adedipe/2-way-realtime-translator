'use client';

import { useState, useCallback } from 'react';
import { copyToClipboard, downloadTranscript } from '@/lib/transcript-export';

type Props = {
  transcript: string;
  translation: string;
  interimText?: string;
  isListening?: boolean;
  detectedLanguage?: 'en' | 'zh' | null;
};

function ActionButton({
  onClick,
  icon,
  label,
  showLabel = false
}: {
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  showLabel?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-slate-500 transition-all hover:bg-white/10 hover:text-white"
      title={label}
    >
      {icon}
      {showLabel && <span className="text-xs">{label}</span>}
    </button>
  );
}

function CopyIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}

function TranscriptSection({
  label,
  text,
  interimText,
  isListening,
  placeholder,
  textColor = "text-white"
}: {
  label: string;
  text: string;
  interimText?: string;
  isListening?: boolean;
  placeholder: string;
  textColor?: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    if (!text) return;
    const success = await copyToClipboard(text);
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [text]);

  return (
    <div className="group">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
          {label}
        </span>
        {text && (
          <div className="opacity-0 transition-opacity group-hover:opacity-100">
            <ActionButton
              onClick={handleCopy}
              icon={copied ? <CheckIcon /> : <CopyIcon />}
              label={copied ? "Copied" : "Copy"}
            />
          </div>
        )}
      </div>
      <div className={`min-h-[60px] text-lg leading-relaxed ${text ? textColor : "text-slate-600"}`}>
        {text ? (
          <>
            {text}
            {interimText && (
              <span className="ml-1 text-slate-500 italic">{interimText}</span>
            )}
            {isListening && !interimText && (
              <span className="ml-1 animate-pulse text-slate-500">|</span>
            )}
          </>
        ) : (
          <span>
            {isListening ? (
              <span className="inline-flex items-center gap-1">
                <span className="animate-pulse">Listening</span>
              </span>
            ) : (
              placeholder
            )}
          </span>
        )}
      </div>
    </div>
  );
}

export default function TranscriptDisplay({
  transcript,
  translation,
  interimText,
  isListening,
  detectedLanguage = null
}: Props) {
  const hasContent = transcript || translation;

  return (
    <div className="space-y-6">
      <TranscriptSection
        label={detectedLanguage === "zh" ? "中文" : "English"}
        text={transcript}
        interimText={interimText}
        isListening={isListening}
        placeholder="Your speech will appear here"
        textColor="text-white"
      />

      <div className="h-px bg-gradient-to-r from-white/10 via-white/5 to-transparent" />

      <TranscriptSection
        label={detectedLanguage === "zh" ? "English" : "中文"}
        text={translation}
        placeholder="Translation will appear here"
        textColor="text-amber-100/90"
      />

      {/* Download button - only show when there's content */}
      {hasContent && (
        <div className="flex justify-end pt-2">
          <button
            onClick={() => downloadTranscript(transcript, translation, detectedLanguage)}
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-slate-500 transition-all hover:bg-white/5 hover:text-slate-300"
          >
            <DownloadIcon />
            Download transcript
          </button>
        </div>
      )}
    </div>
  );
}
