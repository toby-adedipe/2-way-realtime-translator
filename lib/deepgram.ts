export const DEEPGRAM_CONFIG = {
  model: "nova-3",
  language: "multi",
  smart_format: true,
  interim_results: true,
  endpointing: 300,
  utterance_end_ms: 1000,
  encoding: "linear16",
  sample_rate: 16000,
  channels: 1
} as const;

export type TranscriptMessage = {
  type: "transcript";
  text: string;
  isFinal: boolean;
  language: "en" | "zh";
  confidence: number;
};
