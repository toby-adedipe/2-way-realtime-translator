'use client';

import { useCallback } from "react";

type Props = {
  label: string;
  hint?: string;
  active?: boolean;
  disabled?: boolean;
  onPress: () => void;
  onRelease: () => void;
};

export default function SpeakButton({
  label,
  hint,
  active = false,
  disabled = false,
  onPress,
  onRelease
}: Props) {
  const handleClick = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      event.preventDefault();
      if (disabled) return;
      if (active) {
        onRelease();
      } else {
        onPress();
      }
    },
    [active, disabled, onPress, onRelease]
  );

  return (
    <button
      className={`w-full rounded-2xl border px-6 py-5 text-left transition-all duration-200 ${
        active
          ? "border-azure bg-azure/15 text-white shadow-glow"
          : "border-white/10 bg-white/5 hover:border-white/20"
      } ${disabled ? "opacity-60 cursor-not-allowed" : ""}`}
      type="button"
      onClick={handleClick}
      disabled={disabled}
    >
      <div className="flex items-center justify-between">
        <div>
          <div className="text-lg font-semibold">{label}</div>
          {hint ? <div className="text-sm text-slate-300">{hint}</div> : null}
        </div>
        <div
          className={`h-10 w-10 rounded-xl flex items-center justify-center border ${
            active ? "border-azure bg-azure/20" : "border-white/10"
          }`}
        >
          <span className="text-xl">{active ? "●" : "🎤"}</span>
        </div>
      </div>
    </button>
  );
}
