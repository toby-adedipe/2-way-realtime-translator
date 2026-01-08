# 🎙️ Real-Time 2-Way Speech Translator

A premium, low-latency translation application that enables seamless English ↔ Mandarin conversations. Built with **Next.js 14**, **OpenAI**, and **Deepgram** for high-performance streaming transcription and translation.

## ✨ Key Features

- **🚀 Real-Time Streaming:** Transcribe speech as you talk using Deepgram Nova-3.
- **🌍 Auto Language Detection:** Seamlessly switches between English and Mandarin.
- **🧠 Advanced Translation:** Context-aware translation using GPT-4o-mini.
- **🔊 Natural Speech Synthesis:** High-quality voice output via OpenAI TTS.
- **⚡ Low Latency:** Optimized pipeline for < 2s response times.

---

## 🛠️ Tech Stack

- **Frontend:** Next.js 14 (App Router), Tailwind CSS
- **Transcription:** [Deepgram Nova-3](https://deepgram.com/) (Streaming WebSockets)
- **Translation:** [OpenAI GPT-4o-mini](https://openai.com/)
- **TTS:** [OpenAI TTS](https://platform.openai.com/docs/guides/text-to-speech)
- **Server:** Custom Node.js WebSocket Server

---

## 🚀 Getting Started

### 1. Prerequisites

- **Node.js** (v18.x or higher)
- **OpenAI API Key:** [Get it here](https://platform.openai.com/)
- **Deepgram API Key:** [Get it here](https://console.deepgram.com/)

> [!TIP]
> **Deepgram offers a generous $200 credit** to new users, which is more than enough for thousands of minutes of real-time translation!

### 2. Environment Setup

Create a `.env` file in the root directory and add your keys:

```bash
OPENAI_API_KEY=your_openai_api_key_here
DEEPGRAM_API_KEY=your_deepgram_api_key_here
```

### 3. Installation

```bash
npm install
```

### 4. Run Development Server

To enable the WebSocket streaming functionality, you **must** run the custom server script:

```bash
npm run dev
```

The app will be available at [http://localhost:3000](http://localhost:3000).

---

## 🏗️ Architecture

The app uses a hybrid streaming architecture for maximum efficiency:

1. **User Speaks:** Audio streamed via WebSockets to our Node.js server.
2. **Transcription:** Node.js server forwards audio to **Deepgram** for real-time transcription.
3. **Translation:** Finalized transcripts are sent to **OpenAI (GPT-4o-mini)**.
4. **Synthesis:** Translated text is converted to speech via **OpenAI TTS**.
5. **Playback:** Audio chunks are queued and played sequentially in the browser.

---

## 📜 Available Scripts

| Command | Action |
| :--- | :--- |
| `npm run dev` | Starts the custom WebSocket server + Next.js in dev mode |
| `npm run build` | Builds the Next.js application |
| `npm start` | Runs the production server |
| `npm run lint` | Checks for linting errors |

---

Built with ❤️ for seamless communication.