import { NextResponse } from "next/server";
import openai from "@/lib/openai";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const form = await request.formData();
  const audio = form.get("audio");
  const sourceLanguage = (form.get("sourceLanguage") as string) || "en";

  if (!audio || !(audio instanceof Blob)) {
    return NextResponse.json(
      { error: "Audio file is required." },
      { status: 400 }
    );
  }

  try {
    const transcription = await openai.audio.transcriptions.create({
      file: audio as unknown as File,
      model: "whisper-1",
      language: sourceLanguage
    });

    return NextResponse.json({
      transcript: transcription.text,
      language: transcription.language ?? sourceLanguage
    });
  } catch (error) {
    console.error("Transcription failed", error);
    return NextResponse.json(
      { error: "Unable to transcribe audio." },
      { status: 500 }
    );
  }
}
