import { NextResponse } from "next/server";
import openai from "@/lib/openai";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const { text, voice = "alloy" } = await request.json();

  if (!text) {
    return NextResponse.json(
      { error: "Text is required to synthesize speech." },
      { status: 400 }
    );
  }

  try {
    const speech = await openai.audio.speech.create({
      model: "gpt-4o-mini-tts",
      voice,
      input: text,
      response_format: "mp3"
    });

    const audioBuffer = Buffer.from(await speech.arrayBuffer());

    return new NextResponse(audioBuffer, {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg"
      }
    });
  } catch (error) {
    console.error("Speech synthesis failed", error);
    return NextResponse.json(
      { error: "Unable to synthesize speech." },
      { status: 500 }
    );
  }
}
