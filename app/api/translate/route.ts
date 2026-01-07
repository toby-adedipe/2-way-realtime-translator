import { NextResponse } from "next/server";
import openai from "@/lib/openai";

export const dynamic = "force-dynamic";

const encoder = new TextEncoder();

function translationPrompt(source: string, target: string) {
  return `You are a simultaneous interpreter. Translate ${source.toUpperCase()} → ${target.toUpperCase()}.
- Keep meaning, tone, and politeness.
- Return short, natural sentences suitable for real-time speech.
- Do not include explanations or prefixes.`;
}

export async function POST(request: Request) {
  try {
    const { text, sourceLanguage = "en", targetLanguage = "zh" } =
      await request.json();

    if (!text) {
      return NextResponse.json(
        { error: "Missing text to translate." },
        { status: 400 }
      );
    }

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      stream: true,
      messages: [
        {
          role: "system",
          content: translationPrompt(sourceLanguage, targetLanguage)
        },
        { role: "user", content: text }
      ]
    });

    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of completion) {
            const content = chunk.choices[0]?.delta?.content || "";
            if (content) {
              controller.enqueue(encoder.encode(content));
            }
          }
        } catch (error) {
          console.error("Translation stream failed", error);
          controller.error(error);
        } finally {
          controller.close();
        }
      }
    });

    return new NextResponse(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache",
        Connection: "keep-alive"
      }
    });
  } catch (error) {
    console.error("Translation request failed", error);
    return NextResponse.json(
      { error: "Unable to translate text." },
      { status: 500 }
    );
  }
}
