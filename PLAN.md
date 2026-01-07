# Real-Time Bidirectional English ↔ Mandarin Speech Translator

## Overview
A real-time web application enabling two people to have a conversation where:
- **Person A** speaks English → instantly hear Mandarin translation
- **Person B** speaks Mandarin → instantly hear English translation

Target latency: **< 2 seconds** from speaking to hearing translation.

## Use Case
Two people share one device (phone/tablet/laptop). They take turns speaking in their native language, and the app translates and speaks in the other language in near real-time.

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    CONVERSATION MODE                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│   Person A (English)              Person B (Mandarin)            │
│   ┌──────────────┐                ┌──────────────┐               │
│   │ 🎤 Speak EN  │                │ 🎤 Speak ZH  │               │
│   └──────┬───────┘                └──────┬───────┘               │
│          │                               │                       │
│          ▼                               ▼                       │
│   ┌──────────────┐                ┌──────────────┐               │
│   │ Stream Audio │                │ Stream Audio │               │
│   │ to Whisper   │                │ to Whisper   │               │
│   └──────┬───────┘                └──────┬───────┘               │
│          │                               │                       │
│          ▼                               ▼                       │
│   ┌──────────────┐                ┌──────────────┐               │
│   │ GPT-4 Stream │                │ GPT-4 Stream │               │
│   │ EN → ZH      │                │ ZH → EN      │               │
│   └──────┬───────┘                └──────┬───────┘               │
│          │                               │                       │
│          ▼                               ▼                       │
│   ┌──────────────┐                ┌──────────────┐               │
│   │ TTS Stream   │                │ TTS Stream   │               │
│   │ 🔊 Mandarin  │                │ 🔊 English   │               │
│   └──────────────┘                └──────────────┘               │
│                                                                  │
│   < 2 second total latency per turn                              │
└─────────────────────────────────────────────────────────────────┘
```

## Tech Stack

| Component | Technology | Reason |
|-----------|------------|--------|
| Frontend | Next.js 14 (React) | Modern framework, API routes built-in |
| Backend | Next.js API Routes + WebSocket | Real-time streaming support |
| Speech-to-Text | OpenAI Whisper API | Streaming audio transcription |
| Translation | GPT-4 Turbo (streaming) | Fast, context-aware translation |
| Text-to-Speech | OpenAI TTS (streaming) | Low-latency audio output |
| Styling | Tailwind CSS | Rapid UI development |

## Real-Time Pipeline (Streaming)

For < 2 second latency, we use a **streaming pipeline**:

1. **Voice Activity Detection (VAD)** - Detect when user stops speaking
2. **Chunk-based Whisper** - Send audio in small chunks for faster processing
3. **Streaming GPT-4** - Start translating as text comes in
4. **Streaming TTS** - Start playing audio as translation chunks arrive

```typescript
// Streaming pipeline for low latency
async function translateSpeech(audioStream: ReadableStream) {
  // 1. Stream audio to Whisper
  const transcription = await streamToWhisper(audioStream);

  // 2. Stream transcription to GPT-4 for translation
  const translationStream = await openai.chat.completions.create({
    model: "gpt-4-turbo",
    stream: true,
    messages: [
      { role: "system", content: getTranslationPrompt(direction) },
      { role: "user", content: transcription }
    ]
  });

  // 3. Stream translated chunks to TTS
  for await (const chunk of translationStream) {
    const text = chunk.choices[0]?.delta?.content;
    if (text) {
      await streamToTTS(text); // Plays audio as it arrives
    }
  }
}
```

## Project Structure

```
translator/
├── app/
│   ├── page.tsx                   # Main conversation UI
│   ├── layout.tsx                 # Root layout
│   ├── globals.css                # Global styles
│   └── api/
│       ├── transcribe/route.ts    # Whisper streaming endpoint
│       ├── translate/route.ts     # GPT-4 streaming translation
│       └── synthesize/route.ts    # TTS streaming endpoint
├── components/
│   ├── ConversationUI.tsx         # Main two-person conversation interface
│   ├── PersonAPanel.tsx           # English speaker panel
│   ├── PersonBPanel.tsx           # Mandarin speaker panel
│   ├── SpeakButton.tsx            # Hold-to-speak or push-to-talk
│   ├── TranscriptDisplay.tsx      # Shows source & translated text
│   └── AudioWaveform.tsx          # Visual feedback while speaking
├── lib/
│   ├── openai.ts                  # OpenAI client configuration
│   ├── audio-stream.ts            # Audio streaming utilities
│   └── vad.ts                     # Voice activity detection
├── hooks/
│   ├── useAudioStream.ts          # Streaming audio capture
│   ├── useVoiceDetection.ts       # VAD hook
│   └── useRealtimeTranslation.ts  # Full streaming pipeline
├── .env.local
├── package.json
└── tailwind.config.js
```

## Implementation Steps

### Phase 1: Project Setup
1. Initialize Next.js project with TypeScript and Tailwind
2. Install dependencies: `openai`, WebSocket libraries, audio processing
3. Configure environment variables
4. Set up basic layout with two-person UI skeleton

### Phase 2: Audio Streaming Infrastructure
1. Create `useAudioStream` hook for continuous mic capture
2. Implement Voice Activity Detection (VAD) to detect speech boundaries
3. Build audio chunking for streaming upload
4. Add visual waveform feedback component

### Phase 3: Streaming Speech-to-Text
1. Create `/api/transcribe` endpoint with streaming response
2. Implement chunk-based Whisper processing
3. Return partial transcriptions as they complete
4. Handle both English and Mandarin input

### Phase 4: Streaming Translation
1. Create `/api/translate` endpoint with Server-Sent Events (SSE)
2. Use GPT-4 Turbo with streaming enabled
3. Maintain conversation context for natural translations
4. Stream translation chunks back to client

### Phase 5: Streaming Text-to-Speech
1. Create `/api/synthesize` endpoint with audio streaming
2. Use OpenAI TTS with chunked input
3. Stream audio back as PCM/MP3 chunks
4. Handle playback buffering for smooth audio

### Phase 6: Conversation UI
1. Build `ConversationUI` with split-screen layout
2. Create `PersonAPanel` (English) and `PersonBPanel` (Mandarin)
3. Add `SpeakButton` with hold-to-speak functionality
4. Display real-time transcripts and translations
5. Add turn indicators and status feedback

### Phase 7: End-to-End Integration
1. Wire up complete streaming pipeline
2. Optimize for < 2 second latency
3. Add error handling and reconnection logic
4. Implement conversation history

### Phase 8: Polish & Testing
1. Test with various accents and speaking speeds
2. Add mobile-responsive design
3. Add keyboard shortcuts (spacebar to speak)
4. Performance optimization
5. Deploy to Vercel

## Key Files to Create

1. `app/page.tsx` - Main conversation UI
2. `hooks/useAudioStream.ts` - Streaming audio capture
3. `hooks/useRealtimeTranslation.ts` - Full pipeline orchestration
4. `lib/vad.ts` - Voice activity detection
5. `app/api/transcribe/route.ts` - Streaming Whisper
6. `app/api/translate/route.ts` - Streaming GPT-4 translation
7. `app/api/synthesize/route.ts` - Streaming TTS
8. `components/ConversationUI.tsx` - Two-person interface
9. `components/SpeakButton.tsx` - Hold-to-speak control

## UI Mockup

```
┌─────────────────────────────────────────────────────────┐
│              🌐 Real-Time Translator                     │
├────────────────────────┬────────────────────────────────┤
│                        │                                 │
│   👤 English Speaker   │   👤 Mandarin Speaker          │
│                        │                                 │
│   "Hello, how are you?"│   你好，你好吗？                 │
│                        │                                 │
│   ┌────────────────┐   │   ┌────────────────┐           │
│   │                │   │   │                │           │
│   │   🎤 SPEAK     │   │   │   🎤 说话      │           │
│   │  (Hold to talk)│   │   │  (按住说话)    │           │
│   │                │   │   │                │           │
│   └────────────────┘   │   └────────────────┘           │
│                        │                                 │
├────────────────────────┴────────────────────────────────┤
│ Conversation History                                     │
│ ─────────────────────────────────────────────────────── │
│ 🇺🇸 Hello! Nice to meet you.                            │
│ 🔊 你好！很高兴认识你。                                   │
│                                                          │
│ 🇨🇳 我也很高兴认识你。你从哪里来？                        │
│ 🔊 Nice to meet you too. Where are you from?            │
└─────────────────────────────────────────────────────────┘
```

## Environment Variables

```
OPENAI_API_KEY=sk-...
```

## Estimated Latency Breakdown

| Step | Target Time |
|------|-------------|
| Voice Activity Detection | ~100ms |
| Audio upload + Whisper | ~500-800ms |
| GPT-4 Turbo translation | ~300-500ms |
| TTS generation | ~200-400ms |
| **Total** | **~1.1-1.8 seconds** |

## Estimated API Costs

| API | Cost |
|-----|------|
| Whisper | $0.006/min audio |
| GPT-4 Turbo | $0.01/1K input, $0.03/1K output |
| TTS | $0.015/1K characters |
| **Per 1-hour conversation** | **~$2-5** |

## Future Enhancements (Out of Scope)
- Remote conversation mode (two devices via WebRTC)
- Additional language pairs
- Voice cloning for personalized output
- Offline mode with local models
- Mobile apps (iOS/Android)
