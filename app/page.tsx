import ConversationUI from "@/components/ConversationUI";

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-2xl">
        <ConversationUI />
      </div>
    </main>
  );
}
