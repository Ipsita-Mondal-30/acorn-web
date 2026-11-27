import "./globals.css";
import type { Metadata, Viewport } from "next";
import { StoreProvider } from "@/lib/store";
import Nav from "@/components/Nav";

export const metadata: Metadata = { title: "Acorn — your voice-first memory", description: "Say “Hey Acorn” and find what you saved." };
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#e08a1e" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en"><body>
      <StoreProvider>
        <Nav />
        <main className="mx-auto max-w-5xl px-4 pb-20 pt-5">{children}</main>
        <footer className="mx-auto max-w-5xl px-4 pb-8 text-xs text-bark/60">Your memories are stored in this browser only (localStorage) in this build. Speech uses your browser’s built-in voice APIs.</footer>
      </StoreProvider>
    </body></html>
  );
}
