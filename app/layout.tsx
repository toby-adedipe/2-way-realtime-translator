import "./globals.css";
import { Space_Grotesk } from "next/font/google";
import type { Metadata } from "next";

const font = Space_Grotesk({
  subsets: ["latin"],
  display: "swap"
});

export const metadata: Metadata = {
  title: "Real-Time Translator",
  description: "Bidirectional English ↔ Mandarin speech translator"
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body
        className={`${font.className} bg-ink text-mist min-h-screen antialiased`}
      >
        <div className="bg-[radial-gradient(circle_at_20%_20%,rgba(28,136,255,0.14),transparent_35%),radial-gradient(circle_at_80%_0%,rgba(239,68,68,0.12),transparent_25%)]">
          {children}
        </div>
      </body>
    </html>
  );
}
