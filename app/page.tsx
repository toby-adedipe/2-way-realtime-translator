import ConversationUI from "@/components/ConversationUI";

export default function Home() {
  return (
    <main className="max-w-6xl mx-auto px-6 py-12">
      <header className="flex flex-col gap-3 mb-8">
        <p className="uppercase text-xs text-slate-300 tracking-[0.3em]">
          Live Interpreter
        </p>
        <h1 className="text-4xl sm:text-5xl font-semibold">
          Real-Time English ↔ Mandarin Translator
        </h1>
        <p className="text-slate-300 max-w-3xl">
          Hold the mic, speak naturally, and hear the other language in under
          two seconds. Built for in-person conversations sharing one device.
        </p>
      </header>

      <ConversationUI />
    </main>
  );
}
