import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { Navbar } from "@/components/navbar";
import { Toaster } from "@/components/ui/toaster";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "SongFinder – Discover Music You'll Love",
  description:
    "AI-powered music discovery. Find songs by mood, activity, language, and genre. Get personalized recommendations.",
  keywords: ["music", "songs", "recommendations", "AI", "playlist", "mood"],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.className} min-h-screen bg-background text-foreground antialiased`}>
        <Providers>
          <div className="relative flex min-h-screen flex-col">
            <Navbar />
            <main className="flex-1">{children}</main>
            <footer className="border-t py-6 text-center text-sm text-muted-foreground">
              <p>
                © 2024 SongFinder. Music discovery powered by AI.
                <span className="mx-2">·</span>
                Song metadata from Spotify & mock data.
              </p>
            </footer>
          </div>
          <Toaster />
        </Providers>
      </body>
    </html>
  );
}
