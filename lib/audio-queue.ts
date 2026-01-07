export class AudioPlaybackQueue {
  private queue: {
    buffer: ArrayBuffer;
    resolve: () => void;
    reject: (error: unknown) => void;
  }[] = [];
  private isPlaying = false;
  private audioContext: AudioContext | null = null;
  private currentSource: AudioBufferSourceNode | null = null;

  enqueue(buffer: ArrayBuffer) {
    return new Promise<void>((resolve, reject) => {
      this.queue.push({ buffer, resolve, reject });
      this.processQueue();
    });
  }

  private async processQueue() {
    if (this.isPlaying || this.queue.length === 0) return;

    this.isPlaying = true;
    const { buffer, resolve, reject } = this.queue.shift()!;

    try {
      if (!this.audioContext) {
        this.audioContext = new AudioContext();
      }

      const decodedAudio = await this.audioContext.decodeAudioData(
        buffer.slice(0)
      );
      const source = this.audioContext.createBufferSource();
      this.currentSource = source;

      source.buffer = decodedAudio;
      source.connect(this.audioContext.destination);
      source.start();

      source.onended = () => {
        this.currentSource = null;
        this.isPlaying = false;
        resolve();
        this.processQueue();
      };
    } catch (error) {
      this.currentSource = null;
      this.isPlaying = false;
      reject(error);
      this.processQueue();
    }
  }

  clear() {
    this.queue = [];

    if (this.currentSource) {
      try {
        this.currentSource.stop();
      } catch {
        /* noop */
      }
      this.currentSource.disconnect();
      this.currentSource = null;
    }
  }
}
