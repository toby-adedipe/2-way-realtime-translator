'use client';

type Props = {
  level: number;
  isSpeaking: boolean;
};

const baseHeights = [0.4, 0.6, 0.9, 0.7, 0.5, 0.8, 0.65, 0.9];

export default function AudioWaveform({ level, isSpeaking }: Props) {
  const amplitude = Math.min(1, level * 18);

  return (
    <div className="flex items-end gap-1 h-14">
      {baseHeights.map((scale, index) => {
        const height = 10 + (isSpeaking ? 40 : 20) * scale * amplitude + 8;
        return (
          <div
            key={index}
            className={`w-1.5 rounded-full bg-azure wave-bar`}
            style={{
              height: `${height}px`,
              animationDelay: `${index * 0.05}s`,
              opacity: isSpeaking ? 1 : 0.5
            }}
          />
        );
      })}
    </div>
  );
}
