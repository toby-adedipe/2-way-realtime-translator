const { loadEnvConfig } = require("@next/env");

loadEnvConfig(process.cwd());

const { createServer } = require("http");
const next = require("next");
const { WebSocketServer } = require("ws");
const { createClient, LiveTranscriptionEvents } = require("@deepgram/sdk");

const dev = process.env.NODE_ENV !== "production";
const app = next({ dev });
const handle = app.getRequestHandler();

if (!process.env.DEEPGRAM_API_KEY) {
  console.warn(
    "DEEPGRAM_API_KEY is not set. Streaming transcription will fail without it."
  );
}

const deepgram = createClient(process.env.DEEPGRAM_API_KEY);

app.prepare().then(() => {
  const server = createServer((req, res) => {
    handle(req, res);
  });

const wss = new WebSocketServer({ server, path: "/api/stream-transcribe" });

  wss.on("connection", async (clientWs) => {
    console.log("Client connected for streaming transcription");

    const dgConnection = deepgram.listen.live({
      model: "nova-3",
      language: "multi",
      smart_format: true,
      interim_results: true,
      endpointing: 300,
      utterance_end_ms: 1000,
      encoding: "linear16",
      sample_rate: 16000,
      channels: 1
    });

    dgConnection.on(LiveTranscriptionEvents.Open, () => {
      console.log("Deepgram connection opened");
    });

    dgConnection.on(LiveTranscriptionEvents.Transcript, (data) => {
      const alt = data?.channel?.alternatives?.[0];
      const text = alt?.transcript || "";
      const confidence = alt?.confidence ?? 0;
      const detected = data?.channel?.detected_language || "";
      const language = detected.startsWith("zh") ? "zh" : "en";

      clientWs.send(
        JSON.stringify({
          type: "transcript",
          text,
          isFinal: Boolean(data?.is_final),
          language,
          confidence
        })
      );
    });

    dgConnection.on(LiveTranscriptionEvents.Error, (err) => {
      console.error("Deepgram error:", err);
      clientWs.send(
        JSON.stringify({
          type: "error",
          message: err?.message || "Deepgram streaming error"
        })
      );
    });

    dgConnection.on(LiveTranscriptionEvents.Close, () => {
      console.log("Deepgram connection closed");
    });

    clientWs.on("message", (audioData, isBinary) => {
      if (!isBinary) return;
      if (dgConnection.getReadyState() !== 1) return;
      dgConnection.send(audioData);
    });

    clientWs.on("close", () => {
      dgConnection.finish();
      console.log("Client disconnected");
    });
  });

  const PORT = process.env.PORT || 3000;
  server.listen(PORT, () => {
    console.log(`> Ready on http://localhost:${PORT}`);
  });
});
