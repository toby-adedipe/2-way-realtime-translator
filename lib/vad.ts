export function rootMeanSquare(samples: Float32Array): number {
  if (!samples.length) return 0;
  const sum = samples.reduce((acc, sample) => acc + sample * sample, 0);
  return Math.sqrt(sum / samples.length);
}

export function isVoiceActive(samples: Float32Array, threshold = 0.02) {
  return rootMeanSquare(samples) > threshold;
}
