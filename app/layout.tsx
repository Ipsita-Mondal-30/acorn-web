import "./globals.css";
import type { Metadata, Viewport } from "next";
import { StoreProvider } from "@/lib/store";
import Nav from "@/components/Nav";
import PwaRegister from "@/components/PwaRegister";

export const metadata: Metadata = { manifest: "/manifest.webmanifest", title: "Acorn — your voice-first memory", description: "Say “Hey Acorn” and find what you saved." };
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#faf8f2" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en"><head><link rel="preconnect" href="https://fonts.googleapis.com" /><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" /><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Comic+Neue:wght@700&family=Geist:wght@400;500;600&display=swap" /></head><body>
      <StoreProvider>
        <PwaRegister />
        <Nav />
        <main className="mx-auto max-w-5xl px-4 pb-20 pt-5">{children}</main>
        <footer className="mx-auto max-w-5xl px-4 pb-8 text-xs text-bark/60">Your memories live on your own Acorn server (Docker volume). Speech-to-text uses Whisper when configured, otherwise your browser’s speech engine.</footer>
      </StoreProvider>
    </body></html>
  );
}
