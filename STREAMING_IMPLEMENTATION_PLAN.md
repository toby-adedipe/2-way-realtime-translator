# Real-Time Streaming Translation Implementation Plan

## Overview

This document outlines how to upgrade the translator app from batch-mode transcription to true real-time streaming, enabling translation to begin **while the user is still speaking**.

### Key Decisions
- **Transcription Service:** Deepgram Nova-3 (streaming)
- **Deployment:** Self-hosted VPS with custom Next.js server
- **Keep Existing:** OpenAI GPT-4o-mini for translation, OpenAI TTS for synthesis

---

## Current State vs Desired State

| Aspect | Current | With Streaming |
|--------|---------|----------------|
| Transcription | Batch (waits for complete audio) | Streaming (continuous as user speaks) |
| Latency | 1.5-2.5 seconds | 0.5-0.8 seconds |
| Translation trigger | After speech ends | At sentence boundaries during speech |
| Language detection | Manual selection | Automatic from audio |

---

## Why Deepgram Nova-3?

| Criteria | Deepgram Nova-3 | OpenAI Realtime API | Web Speech API |
|----------|-----------------|---------------------|----------------|
| Cost | $0.0077/min | $0.06/min | Free |
| Mandarin Support | Tier 1 (5-10% WER) | Good | Inconsistent |
| Browser Support | All (via server) | All (via server) | Chrome only |
| Quality | 54.2% WER reduction vs competitors | Comparable | Variable |

**Winner:** Deepgram Nova-3 - 88% cheaper than OpenAI with excellent Mandarin support.

---

## Implementation Phases

### Phase 1: Infrastructure Setup

**1.1 Install Dependencies**

```bash
npm install @deepgram/sdk ws
npm install -D @types/ws
```

**1.2 Environment Variables**

Add to `.env`:
```
DEEPGRAM_API_KEY=your_deepgram_api_key
```

Get your API key from [https://console.deepgram.com](https://console.deepgram.com) (includes $200 free credits)

---

### Phase 2: Create New Files

#### 2.1 `/server.js` - Custom Next.js Server with WebSocket

```javascript
const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const { WebSocketServer } = require('ws');
const { createClient } = require('@deepgram/sdk');

const dev = process.env.NODE_ENV !== 'production';
const app = next({ dev });
const handle = app.getRequestHandler();

const deepgram = createClient(process.env.DEEPGRAM_API_KEY);

app.prepare().then(() => {
  const server = createServer((req, res) => {
    const parsedUrl = parse(req.url, true);
    handle(req, res, parsedUrl);
  });

  const wss = new WebSocketServer({ server, path: '/api/stream-transcribe' });

  wss.on('connection', async (clientWs) => {
    console.log('Client connected for streaming transcription');

    // Create Deepgram live transcription connection
    const dgConnection = deepgram.listen.live({
      model: 'nova-3',
      language: 'multi', // Auto-detect English/Mandarin
      smart_format: true,
      interim_results: true,
      endpointing: 300,
      utterance_end_ms: 1000,
    });

    dgConnection.on('open', () => {
      console.log('Deepgram connection opened');
    });

    dgConnection.on('transcript', (data) => {
      const transcript = data.channel.alternatives[0];
      clientWs.send(JSON.stringify({
        type: 'transcript',
        text: transcript.transcript,
        isFinal: data.is_final,
        language: data.channel.detected_language,
        confidence: transcript.confidence,
      }));
    });

    dgConnection.on('error', (err) => {
      console.error('Deepgram error:', err);
      clientWs.send(JSON.stringify({ type: 'error', message: err.message }));
    });

    dgConnection.on('close', () => {
      console.log('Deepgram connection closed');
    });

    // Forward audio from client to Deepgram
    clientWs.on('message', (audioData) => {
      if (dgConnection.getReadyState() === 1) {
        dgConnection.send(audioData);
      }
    });

    clientWs.on('close', () => {
      dgConnection.finish();
      console.log('Client disconnected');
    });
  });

  const PORT = process.env.PORT || 3000;
  server.listen(PORT, () => {
    console.log(`> Ready on http://localhost:${PORT}`);
  });
});
```

#### 2.2 `/lib/deepgram.ts` - Configuration

```typescript
export const DEEPGRAM_CONFIG = {
  model: 'nova-3',
  language: 'multi',
  smart_format: true,
  interim_results: true,
  endpointing: 300,
  utterance_end_ms: 1000,
} as const;

export type TranscriptMessage = {
  type: 'transcript';
  text: string;
  isFinal: boolean;
  language: 'en' | 'zh';
  confidence: number;
};
```

#### 2.3 `/hooks/useStreamingTranscription.ts` - Client WebSocket Hook

```typescript
import { useState, useRef, useCallback, useEffect } from 'react';

type TranscriptCallback = (text: string, isFinal: boolean, language: 'en' | 'zh') => void;

export function useStreamingTranscription(onTranscript: TranscriptCallback) {
  const [isConnected, setIsConnected] = useState(false);
  const [interimText, setInterimText] = useState('');
  const wsRef = useRef<WebSocket | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);

  const connect = useCallback(async () => {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        sampleRate: 16000,
      },
    });

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}/api/stream-transcribe`);
    wsRef.current = ws;

    ws.onopen = () => {
      setIsConnected(true);

      // Start sending audio chunks
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus',
      });
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0 && ws.readyState === WebSocket.OPEN) {
          ws.send(event.data);
        }
      };

      mediaRecorder.start(100); // Send chunks every 100ms
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'transcript') {
        if (data.isFinal) {
          setInterimText('');
          onTranscript(data.text, true, data.language);
        } else {
          setInterimText(data.text);
          onTranscript(data.text, false, data.language);
        }
      }
    };

    ws.onclose = () => {
      setIsConnected(false);
      mediaRecorderRef.current?.stop();
      stream.getTracks().forEach(track => track.stop());
    };
  }, [onTranscript]);

  const disconnect = useCallback(() => {
    mediaRecorderRef.current?.stop();
    wsRef.current?.close();
    setIsConnected(false);
    setInterimText('');
  }, []);

  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  return { connect, disconnect, isConnected, interimText };
}
```

#### 2.4 `/hooks/useStreamingPipeline.ts` - Full Pipeline Orchestration

```typescript
import { useState, useCallback, useRef } from 'react';
import { useStreamingTranscription } from './useStreamingTranscription';

type Status = 'idle' | 'listening' | 'translating' | 'speaking';

export function useStreamingPipeline() {
  const [status, setStatus] = useState<Status>('idle');
  const [transcript, setTranscript] = useState('');
  const [translation, setTranslation] = useState('');
  const [detectedLanguage, setDetectedLanguage] = useState<'en' | 'zh' | null>(null);

  const pendingTextRef = useRef('');
  const translationQueueRef = useRef<string[]>([]);
  const isTranslatingRef = useRef(false);

  const translateAndSpeak = async (text: string, sourceLang: 'en' | 'zh') => {
    const targetLang = sourceLang === 'en' ? 'zh' : 'en';

    setStatus('translating');

    // Stream translation
    const response = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text,
        sourceLanguage: sourceLang,
        targetLanguage: targetLang,
      }),
    });

    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    let translatedText = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      translatedText += decoder.decode(value, { stream: true });
      setTranslation(translatedText);
    }

    // Synthesize and play audio
    setStatus('speaking');
    const audioResponse = await fetch('/api/synthesize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: translatedText, voice: 'alloy' }),
    });

    const audioBuffer = await audioResponse.arrayBuffer();
    const audioContext = new AudioContext();
    const decodedAudio = await audioContext.decodeAudioData(audioBuffer);
    const source = audioContext.createBufferSource();
    source.buffer = decodedAudio;
    source.connect(audioContext.destination);
    source.start();

    return new Promise<void>((resolve) => {
      source.onended = () => resolve();
    });
  };

  const processTranslationQueue = async () => {
    if (isTranslatingRef.current || translationQueueRef.current.length === 0) return;

    isTranslatingRef.current = true;
    const text = translationQueueRef.current.shift()!;

    if (detectedLanguage) {
      await translateAndSpeak(text, detectedLanguage);
    }

    isTranslatingRef.current = false;
    processTranslationQueue(); // Process next in queue
  };

  const handleTranscript = useCallback((text: string, isFinal: boolean, language: 'en' | 'zh') => {
    setDetectedLanguage(language);

    if (isFinal && text.trim()) {
      // Add to transcript history
      setTranscript(prev => prev + (prev ? ' ' : '') + text);

      // Queue for translation
      translationQueueRef.current.push(text);
      processTranslationQueue();
    }
  }, [detectedLanguage]);

  const { connect, disconnect, isConnected, interimText } = useStreamingTranscription(handleTranscript);

  const start = useCallback(async () => {
    setTranscript('');
    setTranslation('');
    setStatus('listening');
    await connect();
  }, [connect]);

  const stop = useCallback(() => {
    disconnect();
    setStatus('idle');
  }, [disconnect]);

  return {
    start,
    stop,
    status,
    transcript,
    interimText,
    translation,
    detectedLanguage,
    isConnected,
  };
}
```

#### 2.5 `/lib/audio-queue.ts` - Audio Playback Queue

```typescript
export class AudioPlaybackQueue {
  private queue: ArrayBuffer[] = [];
  private isPlaying = false;
  private audioContext: AudioContext | null = null;

  async enqueue(audioBuffer: ArrayBuffer) {
    this.queue.push(audioBuffer);
    this.processQueue();
  }

  private async processQueue() {
    if (this.isPlaying || this.queue.length === 0) return;

    this.isPlaying = true;
    const buffer = this.queue.shift()!;

    if (!this.audioContext) {
      this.audioContext = new AudioContext();
    }

    const decodedAudio = await this.audioContext.decodeAudioData(buffer);
    const source = this.audioContext.createBufferSource();
    source.buffer = decodedAudio;
    source.connect(this.audioContext.destination);
    source.start();

    source.onended = () => {
      this.isPlaying = false;
      this.processQueue();
    };
  }

  clear() {
    this.queue = [];
  }
}
```

---

### Phase 3: Modify Existing Files

#### 3.1 Update `/hooks/useAudioStream.ts`

Add a streaming mode option:

```typescript
// Add to existing hook
export function useAudioStream(options?: {
  streaming?: boolean;
  onChunk?: (chunk: Blob) => void;
}) {
  // ... existing code ...

  // For streaming mode, send chunks immediately instead of collecting
  if (options?.streaming && options.onChunk) {
    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        options.onChunk(event.data);
      }
    };
    mediaRecorder.start(100); // 100ms chunks for streaming
  }
}
```

#### 3.2 Update `/components/TranscriptDisplay.tsx`

Support interim (partial) transcripts:

```typescript
interface TranscriptDisplayProps {
  text: string;
  interimText?: string; // Partial transcript being typed
  isListening?: boolean;
}

export function TranscriptDisplay({ text, interimText, isListening }: TranscriptDisplayProps) {
  return (
    <div className="transcript-container">
      <p className="transcript-final">{text}</p>
      {interimText && (
        <p className="transcript-interim text-gray-400 italic">
          {interimText}
        </p>
      )}
      {isListening && !interimText && (
        <span className="listening-indicator animate-pulse">...</span>
      )}
    </div>
  );
}
```

#### 3.3 Update `/components/ConversationUI.tsx`

Integrate the streaming pipeline:

```typescript
import { useStreamingPipeline } from '@/hooks/useStreamingPipeline';

export function ConversationUI() {
  const {
    start,
    stop,
    status,
    transcript,
    interimText,
    translation,
    detectedLanguage,
    isConnected,
  } = useStreamingPipeline();

  return (
    <div>
      {/* Language indicator */}
      {detectedLanguage && (
        <div className="language-badge">
          Detected: {detectedLanguage === 'en' ? 'English' : 'Mandarin'}
        </div>
      )}

      {/* Transcript with interim text */}
      <TranscriptDisplay
        text={transcript}
        interimText={interimText}
        isListening={status === 'listening'}
      />

      {/* Translation output */}
      <div className="translation">
        {translation}
      </div>

      {/* Controls */}
      <button
        onClick={isConnected ? stop : start}
        className={status === 'listening' ? 'recording' : ''}
      >
        {isConnected ? 'Stop' : 'Start Speaking'}
      </button>

      <div className="status">{status}</div>
    </div>
  );
}
```

---

### Phase 4: Update Package Scripts

Update `package.json`:

```json
{
  "scripts": {
    "dev": "node server.js",
    "build": "next build",
    "start": "NODE_ENV=production node server.js"
  }
}
```

---

## Streaming Pipeline Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    STREAMING PIPELINE                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│   User Speaking (continuous)                                     │
│        │                                                         │
│        ▼                                                         │
│   ┌──────────────┐     WebSocket      ┌──────────────┐          │
│   │   Browser    │ ─────────────────> │  server.js   │          │
│   │ AudioStream  │    audio chunks    │  WebSocket   │          │
│   └──────────────┘     (100ms)        └──────┬───────┘          │
│                                              │                   │
│                                              ▼                   │
│                                       ┌──────────────┐          │
│                                       │  Deepgram    │          │
│                                       │  Nova-3 API  │          │
│                                       └──────┬───────┘          │
│                                              │                   │
│        ┌─────────────────────────────────────┘                   │
│        │  interim transcripts (~200ms)                           │
│        ▼                                                         │
│   ┌──────────────┐                                               │
│   │  UI Update   │ ◄─── Show partial text as user speaks         │
│   └──────────────┘                                               │
│        │                                                         │
│        │  on sentence boundary (punctuation or pause)            │
│        ▼                                                         │
│   ┌──────────────┐                                               │
│   │ GPT-4o-mini  │ ◄─── Streaming translation                    │
│   │ Translation  │                                               │
│   └──────┬───────┘                                               │
│          │                                                       │
│          ▼                                                       │
│   ┌──────────────┐                                               │
│   │ OpenAI TTS   │ ◄─── Audio synthesis                          │
│   └──────┬───────┘                                               │
│          │                                                       │
│          ▼                                                       │
│   ┌──────────────┐                                               │
│   │ Audio Queue  │ ◄─── Sequential playback                      │
│   │   Playback   │                                               │
│   └──────────────┘                                               │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## Cost Comparison

| Component | Current (Batch) | With Streaming |
|-----------|-----------------|----------------|
| Transcription | $0.36/hr (Whisper) | $0.46/hr (Deepgram) |
| Translation | ~$0.50/hr | ~$0.50/hr |
| TTS | ~$0.90/hr | ~$0.90/hr |
| **Total** | **~$1.76/hr** | **~$1.86/hr** |

**Impact:** Only ~6% cost increase for 3x latency improvement.

---

## Testing the Implementation

1. **Start the server:**
   ```bash
   npm run dev
   ```

2. **Test WebSocket connection:**
   - Open browser console
   - Check for "Client connected" message in server logs

3. **Test transcription:**
   - Click "Start Speaking"
   - Speak in English or Mandarin
   - Verify interim transcripts appear in real-time
   - Verify language is auto-detected

4. **Test full pipeline:**
   - Speak a sentence
   - Verify translation streams in
   - Verify audio playback works

---

## Troubleshooting

**WebSocket connection fails:**
- Check that you're using the custom server (`node server.js`), not `next dev`
- Verify DEEPGRAM_API_KEY is set

**No transcription:**
- Check browser microphone permissions
- Verify audio is being sent (check Network tab for WebSocket frames)

**Translation not triggering:**
- Ensure Deepgram is returning `is_final: true` events
- Check sentence boundary detection logic

---

## Future Enhancements

1. **Streaming TTS:** Use OpenAI's streaming TTS (when available) for faster audio output
2. **Overlap detection:** Handle when both speakers talk simultaneously
3. **Conversation history:** Persist translated conversations
4. **Voice selection:** Different TTS voices for each language
